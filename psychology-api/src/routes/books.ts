import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/connection';
import { authenticateToken, AuthRequest, requireAdmin } from '../middleware/auth';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response';

const router = Router();

router.get('/categories', (req, res) => {
  const db = getDatabase();

  try {
    const categories = db.prepare(`
      SELECT c.*, COUNT(b.id) as book_count
      FROM book_categories c
      LEFT JOIN books b ON c.id = b.category_id AND b.status = 'published'
      GROUP BY c.id
      ORDER BY c.sort_order ASC
    `).all();

    successResponse(res, categories);
  } catch (error) {
    console.error('Get categories error:', error);
    errorResponse(res, '获取分类失败', 500);
  }
});

router.get('/', (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const categoryId = req.query.category as string;
  const search = req.query.search as string;

  const db = getDatabase();

  try {
    let query = `
      SELECT b.*, c.name as category_name
      FROM books b
      JOIN book_categories c ON b.category_id = c.id
      WHERE b.status = 'published'
    `;
    const params: any[] = [];

    if (categoryId) {
      query += ` AND b.category_id = ?`;
      params.push(categoryId);
    }

    if (search) {
      query += ` AND (b.title LIKE ? OR b.author LIKE ? OR b.tags LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY b.created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const books = db.prepare(query).all(...params);

    let countQuery = `
      SELECT COUNT(*) as total FROM books b
      WHERE b.status = 'published'
    `;
    const countParams: any[] = [];

    if (categoryId) {
      countQuery += ` AND b.category_id = ?`;
      countParams.push(categoryId);
    }
    if (search) {
      countQuery += ` AND (b.title LIKE ? OR b.author LIKE ? OR b.tags LIKE ?)`;
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const count = db.prepare(countQuery).get(...countParams) as { total: number };

    paginatedResponse(res, books, page, limit, count.total);
  } catch (error) {
    console.error('Get books error:', error);
    errorResponse(res, '获取书籍列表失败', 500);
  }
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const db = getDatabase();

  try {
    const book = db.prepare(`
      SELECT b.*, c.name as category_name
      FROM books b
      JOIN book_categories c ON b.category_id = c.id
      WHERE b.id = ? AND b.status = 'published'
    `).get(id);

    if (!book) {
      errorResponse(res, '书籍不存在', 404);
      return;
    }

    db.prepare('UPDATE books SET view_count = view_count + 1 WHERE id = ?').run(id);

    successResponse(res, book);
  } catch (error) {
    console.error('Get book error:', error);
    errorResponse(res, '获取书籍详情失败', 500);
  }
});

router.post('/:id/read', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { progress, lastPosition } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    const existing = db.prepare('SELECT id FROM reading_history WHERE user_id = ? AND book_id = ?')
      .get(req.user!.userId, id);

    if (existing) {
      db.prepare(`
        UPDATE reading_history
        SET progress = ?, last_position = ?, updated_at = ?
        WHERE user_id = ? AND book_id = ?
      `).run(progress || 0, lastPosition || 0, now, req.user!.userId, id);
    } else {
      db.prepare(`
        INSERT INTO reading_history (id, user_id, book_id, progress, last_position, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), req.user!.userId, id, progress || 0, lastPosition || 0, now, now);
    }

    db.prepare(`
      INSERT INTO browsing_history (id, user_id, item_type, item_id, action, created_at)
      VALUES (?, ?, 'book', ?, 'view', ?)
    `).run(uuidv4(), req.user!.userId, id, now);

    successResponse(res, null, '阅读进度已保存');
  } catch (error) {
    console.error('Save reading progress error:', error);
    errorResponse(res, '保存阅读进度失败', 500);
  }
});

// 前台创建书籍（需要管理员权限）
router.post('/', authenticateToken, requireAdmin, [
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

    successResponse(res, { id: bookId }, '书籍创建成功', 201);
  } catch (error) {
    console.error('Create book error:', error);
    errorResponse(res, '创建书籍失败', 500);
  }
});

router.put('/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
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

    successResponse(res, null, '书籍更新成功');
  } catch (error) {
    console.error('Update book error:', error);
    errorResponse(res, '更新书籍失败', 500);
  }
});

router.delete('/:id', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
  const { id } = req.params;
  const db = getDatabase();

  try {
    db.prepare('DELETE FROM books WHERE id = ?').run(id);
    successResponse(res, null, '书籍删除成功');
  } catch (error) {
    console.error('Delete book error:', error);
    errorResponse(res, '删除书籍失败', 500);
  }
});

export default router;
