import type { UserLevel } from './user';

export type UserStatus = 0 | 1;

export interface UserListItem {
  userId: number;
  nickname: string;
  phone: string | null;
  status: UserStatus;
  createdAt: string;
  orderCount: number;
  level: UserLevel;
}

export interface UserOrderSummary {
  orderId: number;
  orderNo: string;
  status: number;
  payAmount: number;
  createdAt: string;
}

export interface UserDetail extends UserListItem {
  avatarUrl: string | null;
  orders: UserOrderSummary[];
}

