import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import personalRouter from './routes/personal';
import discountRouter from './routes/discount';
import { ApiResponse } from './types/api';

const app: Application = express();

app.use(cors());
app.use(express.json());

app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Powered-By', 'Dianshang-Admin');
  next();
});

app.get('/api/health', (req: Request, res: Response) => {
  const response: ApiResponse<{ status: string }> = {
    code: 0,
    message: 'OK',
    data: { status: 'healthy' }
  };

  res.json(response);
});

app.use('/api/personal', personalRouter);
app.use('/api/discounts', discountRouter);

app.use((req: Request, res: Response) => {
  const response: ApiResponse<null> = {
    code: 404,
    message: 'Not Found',
    data: null
  };

  res.status(404).json(response);
});

export default app;

