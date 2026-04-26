import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/connection';
import { authenticateToken, AuthRequest, requireAdmin } from '../middleware/auth';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response';

const router = Router();

router.get('/', (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = (page - 1) * limit;
  const tag = req.query.tag as string;
  const search = req.query.search as string;
  const status = req.query.status as string || 'open';

  const db = getDatabase();

  try {
    let query = `
      SELECT t.*, u.username as author_name, u.nickname as author_nickname, u.avatar as author_avatar
      FROM topics t
      JOIN users u ON t.author_id = u.id
      WHERE t.status = ? AND t.visibility = 'public'
    `;
    const params: any[] = [status];

    if (tag) {
      query += ` AND t.tags LIKE ?`;
      params.push(`%${tag}%`);
    }

    if (search) {
      query += ` AND (t.title LIKE ? OR t.summary LIKE ? OR t.content LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY t.created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const topics = db.prepare(query).all(...params);

    let countQuery = 'SELECT COUNT(*) as total FROM topics WHERE status = ? AND visibility = \'public\'';
    const countParams: any[] = [status];

    if (tag) {
      countQuery += ` AND tags LIKE ?`;
      countParams.push(`%${tag}%`);
    }
    if (search) {
      countQuery += ` AND (title LIKE ? OR summary LIKE ? OR content LIKE ?)`;
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const count = db.prepare(countQuery).get(...countParams) as { total: number };

    paginatedResponse(res, topics, page, limit, count.total);
  } catch (error) {
    console.error('Get topics error:', error);
    errorResponse(res, '获取话题列表失败', 500);
  }
});

router.get('/tags', (req, res) => {
  const db = getDatabase();

  try {
    const topics = db.prepare('SELECT tags FROM topics WHERE status = "open"').all();
    const tagSet = new Set<string>();
    
    topics.forEach((topic: any) => {
      if (topic.tags) {
        topic.tags.split(',').forEach((tag: string) => {
          tagSet.add(tag.trim());
        });
      }
    });

    successResponse(res, Array.from(tagSet));
  } catch (error) {
    console.error('Get tags error:', error);
    errorResponse(res, '获取标签失败', 500);
  }
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const db = getDatabase();

  try {
    const topic = db.prepare(`
      SELECT t.*, u.username as author_name, u.nickname as author_nickname, u.avatar as author_avatar
      FROM topics t
      JOIN users u ON t.author_id = u.id
      WHERE t.id = ?
    `).get(id);

    if (!topic) {
      errorResponse(res, '话题不存在', 404);
      return;
    }

    if (topic.visibility === 'private') {
      errorResponse(res, '该话题为私密话题', 403);
      return;
    }

    db.prepare('UPDATE topics SET view_count = view_count + 1 WHERE id = ?').run(id);

    const collaborators = db.prepare(`
      SELECT u.id, u.username, u.nickname, u.avatar, tc.can_edit, tc.can_delete
      FROM topic_collaborators tc
      JOIN users u ON tc.user_id = u.id
      WHERE tc.topic_id = ?
    `).all(id);

    const versions = db.prepare(`
      SELECT tv.*, u.username as editor_name
      FROM topic_versions tv
      JOIN users u ON tv.editor_id = u.id
      WHERE tv.topic_id = ?
      ORDER BY tv.created_at DESC
      LIMIT 10
    `).all(id);

    successResponse(res, { ...topic, collaborators, versions });
  } catch (error) {
    console.error('Get topic error:', error);
    errorResponse(res, '获取话题详情失败', 500);
  }
});

router.get('/:id/comments', (req, res) => {
  const { id } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const offset = (page - 1) * limit;

  const db = getDatabase();

  try {
    const comments = db.prepare(`
      SELECT c.*, u.username as author_name, u.nickname as author_nickname, u.avatar as author_avatar
      FROM comments c
      JOIN users u ON c.author_id = u.id
      WHERE c.topic_id = ? AND c.parent_id IS NULL
      ORDER BY c.created_at DESC
      LIMIT ? OFFSET ?
    `).all(id, limit, offset);

    const replies = db.prepare(`
      SELECT c.*, u.username as author_name, u.nickname as author_nickname, u.avatar as author_avatar
      FROM comments c
      JOIN users u ON c.author_id = u.id
      WHERE c.topic_id = ? AND c.parent_id IS NOT NULL
      ORDER BY c.created_at ASC
    `).all(id);

    const commentMap = new Map();
    comments.forEach((comment: any) => {
      comment.replies = [];
      commentMap.set(comment.id, comment);
    });

    replies.forEach((reply: any) => {
      const parent = commentMap.get(reply.parent_id);
      if (parent) {
        parent.replies.push(reply);
      }
    });

    const count = db.prepare('SELECT COUNT(*) as total FROM comments WHERE topic_id = ? AND parent_id IS NULL')
      .get(id) as { total: number };

    paginatedResponse(res, comments, page, limit, count.total);
  } catch (error) {
    console.error('Get comments error:', error);
    errorResponse(res, '获取评论失败', 500);
  }
});

router.get('/:id/versions', (req, res) => {
  const { id } = req.params;
  const db = getDatabase();

  try {
    const versions = db.prepare(`
      SELECT tv.*, u.username as editor_name, u.nickname as editor_nickname
      FROM topic_versions tv
      JOIN users u ON tv.editor_id = u.id
      WHERE tv.topic_id = ?
      ORDER BY tv.created_at DESC
    `).all(id);

    successResponse(res, versions);
  } catch (error) {
    console.error('Get versions error:', error);
    errorResponse(res, '获取版本历史失败', 500);
  }
});

router.post('/', authenticateToken, [
  body('title').trim().isLength({ min: 1, max: 200 }),
  body('summary').trim().isLength({ max: 500 }),
  body('content').trim().notEmpty(),
], (req: AuthRequest, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errorResponse(res, '输入数据验证失败', 400);
    return;
  }

  const { title, summary, content, tags, visibility } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    const topicId = uuidv4();
    db.prepare(`
      INSERT INTO topics (id, title, author_id, summary, content, tags, status, is_editable, visibility, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'open', 1, ?, ?, ?)
    `).run(topicId, title, req.user!.userId, summary || null, content, tags || null, visibility || 'public', now, now);

    successResponse(res, { id: topicId }, '话题创建成功', 201);
  } catch (error) {
    console.error('Create topic error:', error);
    errorResponse(res, '创建话题失败', 500);
  }
});

router.post('/:id/comments', authenticateToken, [
  body('content').trim().notEmpty(),
], (req: AuthRequest, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errorResponse(res, '评论内容不能为空', 400);
    return;
  }

  const { id } = req.params;
  const { content, parentId, highlightText } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    const topic = db.prepare('SELECT id, status FROM topics WHERE id = ?').get(id);
    if (!topic) {
      errorResponse(res, '话题不存在', 404);
      return;
    }
    if (topic.status === 'closed') {
      errorResponse(res, '该话题已关闭评论', 403);
      return;
    }

    const commentId = uuidv4();
    db.prepare(`
      INSERT INTO comments (id, topic_id, parent_id, author_id, content, highlight_text, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(commentId, id, parentId || null, req.user!.userId, content, highlightText || null, now, now);

    db.prepare('UPDATE topics SET comment_count = comment_count + 1 WHERE id = ?').run(id);

    db.prepare(`
      INSERT INTO browsing_history (id, user_id, item_type, item_id, action, created_at)
      VALUES (?, ?, 'topic', ?, 'comment', ?)
    `).run(uuidv4(), req.user!.userId, id, now);

    successResponse(res, { id: commentId }, '评论发表成功', 201);
  } catch (error) {
    console.error('Create comment error:', error);
    errorResponse(res, '发表评论失败', 500);
  }
});

router.post('/:id/like', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;
  const db = getDatabase();

  try {
    db.prepare('UPDATE topics SET like_count = like_count + 1 WHERE id = ?').run(id);
    
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO browsing_history (id, user_id, item_type, item_id, action, created_at)
      VALUES (?, ?, 'topic', ?, 'like', ?)
    `).run(uuidv4(), req.user!.userId, id, now);

    successResponse(res, null, '点赞成功');
  } catch (error) {
    console.error('Like topic error:', error);
    errorResponse(res, '点赞失败', 500);
  }
});

router.put('/:id', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { title, summary, content, tags, changeNote } = req.body;
  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    const topic = db.prepare('SELECT author_id, is_editable, title as old_title, content as old_content, summary as old_summary, tags as old_tags FROM topics WHERE id = ?').get(id);
    if (!topic) {
      errorResponse(res, '话题不存在', 404);
      return;
    }

    const isAuthor = topic.author_id === req.user!.userId;
    const isAdmin = req.user!.role === 'admin';
    const collaborator = db.prepare('SELECT can_edit FROM topic_collaborators WHERE topic_id = ? AND user_id = ?')
      .get(id, req.user!.userId);
    const isCollaborator = collaborator && collaborator.can_edit === 1;

    if (!isAuthor && !isAdmin && !isCollaborator) {
      errorResponse(res, '没有权限编辑此话题', 403);
      return;
    }

    if (!topic.is_editable && !isAdmin) {
      errorResponse(res, '该话题已关闭编辑', 403);
      return;
    }

    // Save version history
    db.prepare(`
      INSERT INTO topic_versions (id, topic_id, editor_id, title, content, summary, tags, change_note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), id, req.user!.userId, topic.old_title, topic.old_content, topic.old_summary, topic.old_tags, changeNote || '内容更新', now);

    db.prepare(`
      UPDATE topics SET
        title = COALESCE(?, title),
        summary = COALESCE(?, summary),
        content = COALESCE(?, content),
        tags = COALESCE(?, tags),
        updated_at = ?
      WHERE id = ?
    `).run(title, summary, content, tags, now, id);

    successResponse(res, null, '话题更新成功');
  } catch (error) {
    console.error('Update topic error:', error);
    errorResponse(res, '更新话题失败', 500);
  }
});

router.post('/:id/collaborators', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { userId, canEdit, canDelete } = req.body;
  const db = getDatabase();

  try {
    const topic = db.prepare('SELECT author_id FROM topics WHERE id = ?').get(id);
    if (!topic) {
      errorResponse(res, '话题不存在', 404);
      return;
    }

    if (topic.author_id !== req.user!.userId && req.user!.role !== 'admin') {
      errorResponse(res, '只有话题创建者可以添加协作者', 403);
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO topic_collaborators (id, topic_id, user_id, can_edit, can_delete, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(topic_id, user_id) DO UPDATE SET
        can_edit = excluded.can_edit,
        can_delete = excluded.can_delete
    `).run(uuidv4(), id, userId, canEdit ? 1 : 0, canDelete ? 1 : 0, now);

    successResponse(res, null, '协作者设置成功');
  } catch (error) {
    console.error('Add collaborator error:', error);
    errorResponse(res, '添加协作者失败', 500);
  }
});

router.delete('/:id/collaborators/:userId', authenticateToken, (req: AuthRequest, res) => {
  const { id, userId } = req.params;
  const db = getDatabase();

  try {
    const topic = db.prepare('SELECT author_id FROM topics WHERE id = ?').get(id);
    if (!topic) {
      errorResponse(res, '话题不存在', 404);
      return;
    }

    if (topic.author_id !== req.user!.userId && req.user!.role !== 'admin') {
      errorResponse(res, '只有话题创建者可以移除协作者', 403);
      return;
    }

    db.prepare('DELETE FROM topic_collaborators WHERE topic_id = ? AND user_id = ?').run(id, userId);
    successResponse(res, null, '协作者已移除');
  } catch (error) {
    console.error('Remove collaborator error:', error);
    errorResponse(res, '移除协作者失败', 500);
  }
});

router.put('/:id/visibility', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;
  const { visibility } = req.body;

  if (!['public', 'private', 'collaborators'].includes(visibility)) {
    errorResponse(res, '无效的可见性设置', 400);
    return;
  }

  const db = getDatabase();
  const now = new Date().toISOString();

  try {
    const topic = db.prepare('SELECT author_id FROM topics WHERE id = ?').get(id);
    if (!topic) {
      errorResponse(res, '话题不存在', 404);
      return;
    }

    if (topic.author_id !== req.user!.userId && req.user!.role !== 'admin') {
      errorResponse(res, '只有话题创建者可以修改可见性', 403);
      return;
    }

    db.prepare('UPDATE topics SET visibility = ?, updated_at = ? WHERE id = ?')
      .run(visibility, now, id);
    successResponse(res, null, '可见性设置已更新');
  } catch (error) {
    console.error('Update visibility error:', error);
    errorResponse(res, '更新可见性失败', 500);
  }
});

router.put('/:id/status', authenticateToken, requireAdmin, (req: AuthRequest, res) => {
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
    successResponse(res, null, '话题状态更新成功');
  } catch (error) {
    console.error('Update topic status error:', error);
    errorResponse(res, '更新话题状态失败', 500);
  }
});

router.delete('/:id', authenticateToken, (req: AuthRequest, res) => {
  const { id } = req.params;
  const db = getDatabase();

  try {
    const topic = db.prepare('SELECT author_id FROM topics WHERE id = ?').get(id);
    if (!topic) {
      errorResponse(res, '话题不存在', 404);
      return;
    }

    const isAuthor = topic.author_id === req.user!.userId;
    const isAdmin = req.user!.role === 'admin';
    const collaborator = db.prepare('SELECT can_delete FROM topic_collaborators WHERE topic_id = ? AND user_id = ?')
      .get(id, req.user!.userId);
    const canDelete = collaborator && collaborator.can_delete === 1;

    if (!isAuthor && !isAdmin && !canDelete) {
      errorResponse(res, '没有权限删除此话题', 403);
      return;
    }

    db.prepare('DELETE FROM topics WHERE id = ?').run(id);
    successResponse(res, null, '话题删除成功');
  } catch (error) {
    console.error('Delete topic error:', error);
    errorResponse(res, '删除话题失败', 500);
  }
});

export default router;
