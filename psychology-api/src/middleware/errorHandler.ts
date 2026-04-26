import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '../utils/response';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('Error:', err);

  if (err.name === 'ValidationError') {
    errorResponse(res, `验证错误: ${err.message}`, 400);
    return;
  }

  if (err.name === 'UnauthorizedError') {
    errorResponse(res, '未授权', 401);
    return;
  }

  if (err.name === 'ForbiddenError') {
    errorResponse(res, '禁止访问', 403);
    return;
  }

  if (err.name === 'NotFoundError') {
    errorResponse(res, '资源未找到', 404);
    return;
  }

  errorResponse(res, '服务器内部错误', 500);
}

export function notFoundHandler(req: Request, res: Response): void {
  errorResponse(res, 'API端点未找到', 404);
}
