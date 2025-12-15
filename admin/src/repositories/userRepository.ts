import type { RowDataPacket } from 'mysql2';
import { pool } from '../db';
import type { UserProfile, UserLevel } from '../models/user';

interface UserRow extends RowDataPacket {
  user_id: number;
  nickname: string;
  avatar_url: string | null;
  phone: string | null;
}

export async function getUserProfileById(userId: string): Promise<UserProfile | null> {
  const [rows] = await pool.query<UserRow[]>(
    'SELECT user_id, nickname, phone, avatar_url FROM users WHERE user_id = ?',
    [userId]
  );

  if (!rows.length) return null;
  const row = rows[0];

  const [orderRows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS orderCount FROM orders WHERE user_id = ?',
    [userId]
  );

  const orderCount = orderRows.length
    ? Number((orderRows[0] as any).orderCount ?? 0)
    : 0;

  const level: UserLevel = orderCount >= 3 ? 'vip' : 'normal';

  return {
    id: String(row.user_id),
    name: row.nickname,
    phone: row.phone ?? '',
    avatar: row.avatar_url ?? '',
    orderCount,
    level
  };
}

export async function updateUserProfile(
  userId: string,
  patch: { name?: string; phone?: string; avatar?: string }
): Promise<UserProfile | null> {
  await pool.query(
    `UPDATE users
       SET nickname = COALESCE(?, nickname),
           phone = COALESCE(?, phone),
           avatar_url = COALESCE(?, avatar_url)
     WHERE user_id = ?`,
    [patch.name ?? null, patch.phone ?? null, patch.avatar ?? null, userId]
  );

  return getUserProfileById(userId);
}

export interface PersonalOverview {
  userId: string;
  name: string;
  orderCount: number;
  level: 'normal' | 'vip';
  discountCount: number;
}

export async function getPersonalOverview(userId: string): Promise<PersonalOverview | null> {
  const user = await getUserProfileById(userId);
  if (!user) return null;

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS discountCount FROM discounts WHERE enabled = 1'
  );

  const discountCount = rows.length
    ? Number((rows[0] as any).discountCount ?? 0)
    : 0;

  return {
    userId: user.id,
    name: user.name,
    orderCount: user.orderCount,
    level: user.level,
    discountCount
  };
}

