import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { errorResponse } from '../utils/response';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    username: string;
    role: string;
  };
}

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    errorResponse(res, '未提供访问令牌', 401);
    return;
  }

  const decoded = verifyAccessToken(token);
  if (!decoded) {
    errorResponse(res, '访问令牌无效或已过期', 403);
    return;
  }

  req.user = {
    userId: decoded.userId,
    username: decoded.username,
    role: decoded.role,
  };

  next();
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    errorResponse(res, '需要管理员权限', 403);
    return;
  }
  next();
}
