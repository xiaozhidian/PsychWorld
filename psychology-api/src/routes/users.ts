import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import { getDatabase } from '../database/connection';
import { authenticateToken, AuthRequest, requireAdmin } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/response';

const router = Router();

router.get('/profile', authenticateToken, (req: AuthRequest, res) => {
  const db = getDatabase();
  
  try {
    const user = db.prepare(`
      SELECT id, username, email, nickname, avatar, bio, role, status, created_at, last_login_at
      FROM users WHERE id = ?
    `).get(req.user!.userId);

    if (!user) {
      errorResponse(res, '用户不存在', 404);
      return;
    }

    successResponse(res, user);
  } catch (error) {
    console.error('Get profile error:', error);
    errorResponse(res, '获取用户信息失败', 500);
  }
});

router.put('/profile', authenticateToken, [
  body('nickname').optional().trim().isLength({ max: 50 }),
  body('bio').optional().trim().isLength({ max: 500 }),
], (req: AuthRequest, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errorResponse(res, '输入数据验证失败', 400);
    return;
  }

  const { nickname, bio, avatar } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare(`
      UPDATE users SET nickname = ?, bio = ?, avatar = ?, updated_at = ?
      WHERE id = ?
    `).run(nickname || null, bio || null, avatar || null, now, req.user!.userId);

    successResponse(res, null, '个人资料更新成功');
  } catch (error) {
    console.error('Update profile error:', error);
    errorResponse(res, '更新个人资料失败', 500);
  }
});

router.put('/password', authenticateToken, [
  body('oldPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 }),
], (req: AuthRequest, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errorResponse(res, '输入数据验证失败', 400);
    return;
  }

  const { oldPassword, newPassword } = req.body;
  const db = getDatabase();

  try {
    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.userId);
    if (!user) {
      errorResponse(res, '用户不存在', 404);
      return;
    }

    const validPassword = bcrypt.compareSync(oldPassword, user.password_hash);
    if (!validPassword) {
      errorResponse(res, '原密码错误', 400);
      return;
    }

    const newPasswordHash = bcrypt.hashSync(newPassword, 10);
    const now = new Date().toISOString();

    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .run(newPasswordHash, now, req.user!.userId);

    successResponse(res, null, '密码修改成功');
  } catch (error) {
    console.error('Change password error:', error);
    errorResponse(res, '修改密码失败', 500);
  }
});

router.get('/reading-history', authenticateToken, (req: AuthRequest, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  const db = getDatabase();

  try {
    const history = db.prepare(`
      SELECT rh.*, b.title as book_title, b.author, b.cover
      FROM reading_history rh
      JOIN books b ON rh.book_id = b.id
      WHERE rh.user_id = ?
      ORDER BY rh.updated_at DESC
      LIMIT ? OFFSET ?
    `).all(req.user!.userId, limit, offset);

    const count = db.prepare('SELECT COUNT(*) as total FROM reading_history WHERE user_id = ?')
      .get(req.user!.userId) as { total: number };

    successResponse(res, {
      items: history,
      pagination: {
        page,
        limit,
        total: count.total,
        totalPages: Math.ceil(count.total / limit),
      },
    });
  } catch (error) {
    console.error('Get reading history error:', error);
    errorResponse(res, '获取阅读历史失败', 500);
  }
});

router.get('/browsing-history', authenticateToken, (req: AuthRequest, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;

  const db = getDatabase();

  try {
    const history = db.prepare(`
      SELECT bh.*, 
        CASE 
          WHEN bh.item_type = 'book' THEN (SELECT title FROM books WHERE id = bh.item_id)
          WHEN bh.item_type = 'topic' THEN (SELECT title FROM topics WHERE id = bh.item_id)
        END as item_title
      FROM browsing_history bh
      WHERE bh.user_id = ?
      ORDER BY bh.created_at DESC
      LIMIT ? OFFSET ?
    `).all(req.user!.userId, limit, offset);

    const count = db.prepare('SELECT COUNT(*) as total FROM browsing_history WHERE user_id = ?')
      .get(req.user!.userId) as { total: number };

    successResponse(res, {
      items: history,
      pagination: {
        page,
        limit,
        total: count.total,
        totalPages: Math.ceil(count.total / limit),
      },
    });
  } catch (error) {
    console.error('Get browsing history error:', error);
    errorResponse(res, '获取浏览记录失败', 500);
  }
});

router.delete('/browsing-history', authenticateToken, (req: AuthRequest, res) => {
  const db = getDatabase();

  try {
    db.prepare('DELETE FROM browsing_history WHERE user_id = ?').run(req.user!.userId);
    successResponse(res, null, '浏览记录已清空');
  } catch (error) {
    console.error('Clear browsing history error:', error);
    errorResponse(res, '清空浏览记录失败', 500);
  }
});

router.get('/', authenticateToken, requireAdmin, (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const search = req.query.search as string;

  const db = getDatabase();

  try {
    let query = `
      SELECT id, username, email, nickname, role, status, created_at, last_login_at
      FROM users
      WHERE 1=1
    `;
    const params: any[] = [];

    if (search) {
      query += ` AND (username LIKE ? OR email LIKE ? OR nickname LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const users = db.prepare(query).all(...params);

    let countQuery = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
    const countParams: any[] = [];
    if (search) {
      countQuery += ` AND (username LIKE ? OR email LIKE ? OR nickname LIKE ?)`;
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    const count = db.prepare(countQuery).get(...countParams) as { total: number };

    successResponse(res, {
      items: users,
      pagination: {
        page,
        limit,
        total: count.total,
        totalPages: Math.ceil(count.total / limit),
      },
    });
  } catch (error) {
    console.error('Get users error:', error);
    errorResponse(res, '获取用户列表失败', 500);
  }
});

router.put('/:id/status', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!['active', 'inactive', 'banned'].includes(status)) {
    errorResponse(res, '无效的状态值', 400);
    return;
  }

  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?')
      .run(status, now, id);
    successResponse(res, null, '用户状态更新成功');
  } catch (error) {
    console.error('Update user status error:', error);
    errorResponse(res, '更新用户状态失败', 500);
  }
});

export default router;
