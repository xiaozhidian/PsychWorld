import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/connection';
import { authenticateToken, AuthRequest, requireAdmin } from '../middleware/auth';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response';

const router = Router();

router.get('/dashboard', authenticateToken, requireAdmin, (req, res) => {
  const db = getDatabase();

  try {
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    const bookCount = db.prepare('SELECT COUNT(*) as count FROM books').get() as { count: number };
    const topicCount = db.prepare('SELECT COUNT(*) as count FROM topics').get() as { count: number };
    const commentCount = db.prepare('SELECT COUNT(*) as count FROM comments').get() as { count: number };

    const today = new Date().toISOString().split('T')[0];
    const todayUserCount = db.prepare(`
      SELECT COUNT(*) as count FROM users WHERE DATE(created_at) = ?
    `).get(today) as { count: number };

    const todayTopicCount = db.prepare(`
      SELECT COUNT(*) as count FROM topics WHERE DATE(created_at) = ?
    `).get(today) as { count: number };

    const recentUsers = db.prepare(`
      SELECT id, username, email, nickname, created_at
      FROM users ORDER BY created_at DESC LIMIT 5
    `).all();

    const recentTopics = db.prepare(`
      SELECT t.id, t.title, t.status, t.created_at, u.username as author_name
      FROM topics t
      JOIN users u ON t.author_id = u.id
      ORDER BY t.created_at DESC LIMIT 5
    `).all();

    successResponse(res, {
      stats: {
        totalUsers: userCount.count,
        totalBooks: bookCount.count,
        totalTopics: topicCount.count,
        totalComments: commentCount.count,
        todayNewUsers: todayUserCount.count,
        todayNewTopics: todayTopicCount.count,
      },
      recentUsers,
      recentTopics,
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    errorResponse(res, '获取仪表盘数据失败', 500);
  }
});

router.get('/users', authenticateToken, requireAdmin, (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const search = req.query.search as string;
  const status = req.query.status as string;

  const db = getDatabase();

  try {
    let query = `
      SELECT id, username, email, nickname, avatar, role, status, created_at, last_login_at
      FROM users WHERE 1=1
    `;
    const params: any[] = [];

    if (search) {
      query += ` AND (username LIKE ? OR email LIKE ? OR nickname LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      query += ` AND status = ?`;
      params.push(status);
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
    if (status) {
      countQuery += ` AND status = ?`;
      countParams.push(status);
    }

    const count = db.prepare(countQuery).get(...countParams) as { total: number };

    paginatedResponse(res, users, page, limit, count.total);
  } catch (error) {
    console.error('Get admin users error:', error);
    errorResponse(res, '获取用户列表失败', 500);
  }
});

router.get('/users/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = getDatabase();

  try {
    const user = db.prepare(`
      SELECT id, username, email, nickname, avatar, bio, role, status, created_at, updated_at, last_login_at
      FROM users WHERE id = ?
    `).get(id);

    if (!user) {
      errorResponse(res, '用户不存在', 404);
      return;
    }

    successResponse(res, user);
  } catch (error) {
    console.error('Get user detail error:', error);
    errorResponse(res, '获取用户详情失败', 500);
  }
});

router.put('/users/:id/role', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!['user', 'admin'].includes(role)) {
    errorResponse(res, '无效的角色值', 400);
    return;
  }

  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?')
      .run(role, now, id);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'update_user_role', 'user', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, `角色改为${role}`, now);

    successResponse(res, null, '用户角色更新成功');
  } catch (error) {
    console.error('Update user role error:', error);
    errorResponse(res, '更新用户角色失败', 500);
  }
});

router.delete('/users/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare('DELETE FROM users WHERE id = ?').run(id);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'delete_user', 'user', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, '删除用户', now);

    successResponse(res, null, '用户删除成功');
  } catch (error) {
    console.error('Delete user error:', error);
    errorResponse(res, '删除用户失败', 500);
  }
});

router.put('/users/:id/status', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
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

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'update_user_status', 'user', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, `状态改为${status}`, now);

    successResponse(res, null, '用户状态更新成功');
  } catch (error) {
    console.error('Update user status error:', error);
    errorResponse(res, '更新用户状态失败', 500);
  }
});

router.get('/books', authenticateToken, requireAdmin, (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const status = req.query.status as string;

  const db = getDatabase();

  try {
    let query = `
      SELECT b.*, c.name as category_name
      FROM books b
      JOIN book_categories c ON b.category_id = c.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status) {
      query += ` AND b.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY b.created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const books = db.prepare(query).all(...params);

    let countQuery = 'SELECT COUNT(*) as total FROM books WHERE 1=1';
    const countParams: any[] = [];
    if (status) {
      countQuery += ` AND status = ?`;
      countParams.push(status);
    }

    const count = db.prepare(countQuery).get(...countParams) as { total: number };

    paginatedResponse(res, books, page, limit, count.total);
  } catch (error) {
    console.error('Get admin books error:', error);
    errorResponse(res, '获取书籍列表失败', 500);
  }
});

router.post('/books', authenticateToken, requireAdmin, [
  body('title').trim().notEmpty().withMessage('书名不能为空'),
  body('author').trim().notEmpty().withMessage('作者不能为空'),
  body('categoryId').notEmpty().withMessage('分类不能为空'),
  body('content').notEmpty().withMessage('内容不能为空'),
], (req: AuthRequest, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errorResponse(res, '输入数据验证失败', 400);
    return;
  }

  const { title, author, era, categoryId, description, cover, content, tags, filePath, fileType } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    const bookId = uuidv4();
    db.prepare(`
      INSERT INTO books (id, title, author, era, category_id, description, cover, content, tags, file_path, file_type, status, created_at, updated_at, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?)
    `).run(bookId, title, author, era || null, categoryId, description || null, cover || null, content, tags || null, filePath || null, fileType || null, now, now, req.user!.userId);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'create_book', 'book', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, bookId, `创建书籍: ${title}`, now);

    successResponse(res, { id: bookId }, '书籍创建成功', 201);
  } catch (error) {
    console.error('Create book error:', error);
    errorResponse(res, '创建书籍失败', 500);
  }
});

router.put('/books/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { title, author, era, categoryId, description, cover, content, tags, status, filePath, fileType } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare(`
      UPDATE books SET
        title = COALESCE(?, title),
        author = COALESCE(?, author),
        era = COALESCE(?, era),
        category_id = COALESCE(?, category_id),
        description = COALESCE(?, description),
        cover = COALESCE(?, cover),
        content = COALESCE(?, content),
        tags = COALESCE(?, tags),
        status = COALESCE(?, status),
        file_path = COALESCE(?, file_path),
        file_type = COALESCE(?, file_type),
        updated_at = ?
      WHERE id = ?
    `).run(title, author, era, categoryId, description, cover, content, tags, status, filePath, fileType, now, id);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'update_book', 'book', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, `更新书籍: ${title || id}`, now);

    successResponse(res, null, '书籍更新成功');
  } catch (error) {
    console.error('Update book error:', error);
    errorResponse(res, '更新书籍失败', 500);
  }
});

router.get('/books/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = getDatabase();

  try {
    const book = db.prepare(`
      SELECT b.*, c.name as category_name
      FROM books b
      JOIN book_categories c ON b.category_id = c.id
      WHERE b.id = ?
    `).get(id);

    if (!book) {
      errorResponse(res, '书籍不存在', 404);
      return;
    }

    successResponse(res, book);
  } catch (error) {
    console.error('Get book detail error:', error);
    errorResponse(res, '获取书籍详情失败', 500);
  }
});

router.delete('/books/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare('DELETE FROM books WHERE id = ?').run(id);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'delete_book', 'book', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, '删除书籍', now);

    successResponse(res, null, '书籍删除成功');
  } catch (error) {
    console.error('Delete book error:', error);
    errorResponse(res, '删除书籍失败', 500);
  }
});

router.get('/topics', authenticateToken, requireAdmin, (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const status = req.query.status as string;

  const db = getDatabase();

  try {
    let query = `
      SELECT t.*, u.username as author_name
      FROM topics t
      JOIN users u ON t.author_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status) {
      query += ` AND t.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY t.created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const topics = db.prepare(query).all(...params);

    let countQuery = 'SELECT COUNT(*) as total FROM topics WHERE 1=1';
    const countParams: any[] = [];
    if (status) {
      countQuery += ` AND status = ?`;
      countParams.push(status);
    }

    const count = db.prepare(countQuery).get(...countParams) as { total: number };

    paginatedResponse(res, topics, page, limit, count.total);
  } catch (error) {
    console.error('Get admin topics error:', error);
    errorResponse(res, '获取话题列表失败', 500);
  }
});

router.get('/topics/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const db = getDatabase();

  try {
    const topic = db.prepare(`
      SELECT t.*, u.username as author_name
      FROM topics t
      JOIN users u ON t.author_id = u.id
      WHERE t.id = ?
    `).get(id);

    if (!topic) {
      errorResponse(res, '话题不存在', 404);
      return;
    }

    successResponse(res, topic);
  } catch (error) {
    console.error('Get topic detail error:', error);
    errorResponse(res, '获取话题详情失败', 500);
  }
});

router.put('/topics/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { title, summary, content, tags, status, isEditable } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare(`
      UPDATE topics SET
        title = COALESCE(?, title),
        summary = COALESCE(?, summary),
        content = COALESCE(?, content),
        tags = COALESCE(?, tags),
        status = COALESCE(?, status),
        is_editable = COALESCE(?, is_editable),
        updated_at = ?
      WHERE id = ?
    `).run(title, summary, content, tags, status, isEditable !== undefined ? (isEditable ? 1 : 0) : undefined, now, id);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'update_topic', 'topic', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, `更新话题: ${title || id}`, now);

    successResponse(res, null, '话题更新成功');
  } catch (error) {
    console.error('Update topic error:', error);
    errorResponse(res, '更新话题失败', 500);
  }
});

router.delete('/topics/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare('DELETE FROM topics WHERE id = ?').run(id);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'delete_topic', 'topic', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, '删除话题', now);

    successResponse(res, null, '话题删除成功');
  } catch (error) {
    console.error('Delete topic error:', error);
    errorResponse(res, '删除话题失败', 500);
  }
});

router.put('/topics/:id/status', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!['open', 'closed', 'archived'].includes(status)) {
    errorResponse(res, '无效的状态值', 400);
    return;
  }

  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare('UPDATE topics SET status = ?, updated_at = ? WHERE id = ?')
      .run(status, now, id);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'update_topic_status', 'topic', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, `状态改为${status}`, now);

    successResponse(res, null, '话题状态更新成功');
  } catch (error) {
    console.error('Update topic status error:', error);
    errorResponse(res, '更新话题状态失败', 500);
  }
});

router.get('/settings', authenticateToken, requireAdmin, (req, res) => {
  const db = getDatabase();

  try {
    const settings = db.prepare('SELECT * FROM system_settings').all();
    successResponse(res, settings);
  } catch (error) {
    console.error('Get settings error:', error);
    errorResponse(res, '获取系统设置失败', 500);
  }
});

router.put('/settings/:key', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { key } = req.params;
  const { value } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    const existing = db.prepare('SELECT id FROM system_settings WHERE key = ?').get(key);

    if (existing) {
      db.prepare('UPDATE system_settings SET value = ?, updated_at = ?, updated_by = ? WHERE key = ?')
        .run(value, now, req.user!.userId, key);
    } else {
      db.prepare(`
        INSERT INTO system_settings (id, key, value, updated_at, updated_by)
        VALUES (?, ?, ?, ?, ?)
      `).run(uuidv4(), key, value, now, req.user!.userId);
    }

    successResponse(res, null, '设置更新成功');
  } catch (error) {
    console.error('Update setting error:', error);
    errorResponse(res, '更新设置失败', 500);
  }
});

router.get('/categories', authenticateToken, requireAdmin, (req, res) => {
  const db = getDatabase();

  try {
    const categories = db.prepare(`
      SELECT * FROM book_categories ORDER BY sort_order ASC, created_at DESC
    `).all();

    successResponse(res, categories);
  } catch (error) {
    console.error('Get categories error:', error);
    errorResponse(res, '获取分类列表失败', 500);
  }
});

router.post('/categories', authenticateToken, requireAdmin, [
  body('name').trim().notEmpty(),
], (req: AuthRequest, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errorResponse(res, '输入数据验证失败', 400);
    return;
  }

  const { name, description, icon, sortOrder } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    const categoryId = uuidv4();
    db.prepare(`
      INSERT INTO book_categories (id, name, description, icon, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(categoryId, name, description || null, icon || 'BookOpen', sortOrder || 0, now);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'create_category', 'category', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, categoryId, `创建分类: ${name}`, now);

    successResponse(res, { id: categoryId }, '分类创建成功', 201);
  } catch (error) {
    console.error('Create category error:', error);
    errorResponse(res, '创建分类失败', 500);
  }
});

router.put('/categories/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { name, description, icon, sortOrder } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare(`
      UPDATE book_categories SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        icon = COALESCE(?, icon),
        sort_order = COALESCE(?, sort_order)
      WHERE id = ?
    `).run(name, description, icon, sortOrder, id);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'update_category', 'category', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, `更新分类: ${name || id}`, now);

    successResponse(res, null, '分类更新成功');
  } catch (error) {
    console.error('Update category error:', error);
    errorResponse(res, '更新分类失败', 500);
  }
});

router.delete('/categories/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    db.prepare('DELETE FROM book_categories WHERE id = ?').run(id);

    db.prepare(`
      INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at)
      VALUES (?, ?, 'delete_category', 'category', ?, ?, ?)
    `).run(uuidv4(), req.user!.userId, id, '删除分类', now);

    successResponse(res, null, '分类删除成功');
  } catch (error) {
    console.error('Delete category error:', error);
    errorResponse(res, '删除分类失败', 500);
  }
});

router.get('/logs', authenticateToken, requireAdmin, (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const offset = (page - 1) * limit;

  const db = getDatabase();

  try {
    const logs = db.prepare(`
      SELECT al.*, u.username as admin_name
      FROM admin_logs al
      JOIN users u ON al.admin_id = u.id
      ORDER BY al.created_at DESC
      LIMIT ? OFFSET ?
    `).all(limit, offset);

    const count = db.prepare('SELECT COUNT(*) as total FROM admin_logs').get() as { total: number };

    paginatedResponse(res, logs, page, limit, count.total);
  } catch (error) {
    console.error('Get admin logs error:', error);
    errorResponse(res, '获取操作日志失败', 500);
  }
});

export default router;
