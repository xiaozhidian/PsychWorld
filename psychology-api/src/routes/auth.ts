import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/connection';
import { generateAccessToken, generateRefreshToken } from '../utils/jwt';
import { successResponse, errorResponse } from '../utils/response';

const router = Router();

router.post('/register', [
  body('username').trim().isLength({ min: 3, max: 20 }).withMessage('用户名长度必须在3-20个字符之间').matches(/^[a-zA-Z0-9_]+$/).withMessage('用户名只能包含字母、数字和下划线'),
  body('email').isEmail().withMessage('请输入有效的邮箱地址').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('密码长度至少为6个字符'),
  body('nickname').optional().trim().isLength({ max: 50 }).withMessage('昵称长度不能超过50个字符'),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(e => e.msg).join(', ');
    errorResponse(res, `输入数据验证失败: ${errorMessages}`, 400);
    return;
  }

  const { username, email, password, nickname } = req.body;
  const db = getDatabase();

  try {
    const existingUser = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
    if (existingUser) {
      errorResponse(res, '用户名或邮箱已存在', 409);
      return;
    }

    const userId = uuidv4();
    const passwordHash = bcrypt.hashSync(password, 10);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, username, email, password_hash, nickname, role, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'user', 'active', ?, ?)
    `).run(userId, username, email, passwordHash, nickname || username, now, now);

    const accessToken = generateAccessToken({ userId, username, role: 'user' });
    const refreshToken = generateRefreshToken({ userId, username, role: 'user' });

    successResponse(res, {
      user: {
        id: userId,
        username,
        email,
        nickname: nickname || username,
        role: 'user',
      },
      accessToken,
      refreshToken,
    }, '注册成功', 201);
  } catch (error) {
    console.error('Register error:', error);
    errorResponse(res, '注册失败', 500);
  }
});

router.post('/login', [
  body('username').trim().notEmpty().withMessage('用户名不能为空'),
  body('password').notEmpty().withMessage('密码不能为空'),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errorResponse(res, '请输入用户名和密码', 400);
    return;
  }

  const { username, password } = req.body;
  const db = getDatabase();

  try {
    const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(username, username);
    if (!user) {
      errorResponse(res, '用户名或密码错误', 401);
      return;
    }

    if (user.status === 'banned') {
      errorResponse(res, '账号已被封禁', 403);
      return;
    }

    const validPassword = bcrypt.compareSync(password, user.password_hash);
    if (!validPassword) {
      errorResponse(res, '用户名或密码错误', 401);
      return;
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now, user.id);

    const accessToken = generateAccessToken({ userId: user.id, username: user.username, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user.id, username: user.username, role: user.role });

    successResponse(res, {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        nickname: user.nickname,
        avatar: user.avatar,
        bio: user.bio,
        role: user.role,
      },
      accessToken,
      refreshToken,
    }, '登录成功');
  } catch (error) {
    console.error('Login error:', error);
    errorResponse(res, '登录失败', 500);
  }
});

router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    errorResponse(res, '未提供刷新令牌', 401);
    return;
  }

  const { verifyRefreshToken } = require('../utils/jwt');
  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) {
    errorResponse(res, '刷新令牌无效', 403);
    return;
  }

  const newAccessToken = generateAccessToken({
    userId: decoded.userId,
    username: decoded.username,
    role: decoded.role,
  });

  successResponse(res, { accessToken: newAccessToken }, '令牌刷新成功');
});

export default router;
