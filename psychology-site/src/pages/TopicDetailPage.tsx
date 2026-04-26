import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, MessageCircle, Eye, ThumbsUp, Tag,
  Users, Send, Heart, Reply, Quote, Edit3, History,
  Lock, Globe, UserPlus, Trash2, Check, X
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Comment } from '../data/topics';

function CommentItem({ comment, depth = 0 }: { comment: Comment; depth?: number }) {
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(comment.likes);

  const handleLike = () => {
    if (liked) {
      setLikeCount(likeCount - 1);
    } else {
      setLikeCount(likeCount + 1);
    }
    setLiked(!liked);
  };

  return (
    <div className={`${depth > 0 ? 'ml-8 mt-4 border-l-2 border-border-light pl-4' : 'mt-4'}`}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 bg-bg-cream rounded-full flex items-center justify-center text-xl flex-shrink-0">
          {comment.avatar}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-text-main">{comment.author}</span>
            <span className="text-xs text-text-muted">{comment.timestamp}</span>
          </div>

          {comment.highlight && (
            <div className="bg-primary/5 border-l-4 border-primary rounded-r-lg p-3 mb-2 text-sm text-text-muted italic">
              <Quote size={14} className="inline mr-1 text-primary" />
              {comment.highlight}
            </div>
          )}

          <p className="text-text-muted leading-relaxed mb-2">{comment.content}</p>

          <div className="flex items-center gap-4 text-sm">
            <button
              onClick={handleLike}
              className={`inline-flex items-center gap-1 transition ${
                liked ? 'text-red-500' : 'text-text-muted hover:text-red-500'
              }`}
            >
              <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
              <span>{likeCount}</span>
            </button>
            <button
              onClick={() => setShowReply(!showReply)}
              className="inline-flex items-center gap-1 text-text-muted hover:text-primary transition"
            >
              <Reply size={14} />
              <span>回复</span>
            </button>
          </div>

          {showReply && (
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                placeholder="写下你的回复..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1 px-4 py-2 bg-white border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
              />
              <button
                onClick={() => {
                  setReplyText('');
                  setShowReply(false);
                }}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition text-sm"
              >
                <Send size={14} />
              </button>
            </div>
          )}

          {comment.replies && comment.replies.length > 0 && (
            <div className="mt-2">
              {comment.replies.map(reply => (
                <CommentItem key={reply.id} comment={reply} depth={depth + 1} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TopicDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isLoggedIn } = useAuth();
  const [topic, setTopic] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [versions, setVersions] = useState<any[]>([]);
  const [commentText, setCommentText] = useState('');
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [showCollaborators, setShowCollaborators] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', summary: '', content: '', tags: '', changeNote: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      loadTopic();
      loadComments();
    }
  }, [id]);

  const loadTopic = async () => {
    try {
      const response = await api.getTopic(id!);
      if (response.success) {
        setTopic(response.data);
        setEditForm({
          title: response.data.title,
          summary: response.data.summary || '',
          content: response.data.content,
          tags: response.data.tags || '',
          changeNote: '',
        });
      }
    } catch (error: any) {
      setError(error.message || '加载话题失败');
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async () => {
    try {
      const response = await api.getTopicComments(id!);
      if (response.success) {
        // 后端可能返回 data 或 data.items
        const commentsData = response.data?.items || response.data || [];
        setComments(commentsData);
      }
    } catch (error) {
      console.error('Load comments error:', error);
    }
  };

  const loadVersions = async () => {
    try {
      const response = await api.request<any>(`/topics/${id}/versions`);
      if (response.success) {
        setVersions(response.data || []);
      }
    } catch (error) {
      console.error('Load versions error:', error);
    }
  };

  const handleLike = async () => {
    if (!isLoggedIn) {
      setError('请先登录');
      return;
    }
    try {
      await api.likeTopic(id!);
      setLiked(true);
      setTopic({ ...topic, like_count: topic.like_count + 1 });
    } catch (error: any) {
      setError(error.message);
    }
  };

  const handleComment = async () => {
    if (!isLoggedIn) {
      setError('请先登录');
      return;
    }
    if (!commentText.trim()) return;

    try {
      await api.createComment(id!, commentText);
      setCommentText('');
      loadComments();
    } catch (error: any) {
      setError(error.message);
    }
  };

  const handleEdit = async () => {
    try {
      await api.request<any>(`/topics/${id}`, {
        method: 'PUT',
        body: JSON.stringify(editForm),
      });
      setShowEdit(false);
      loadTopic();
    } catch (error: any) {
      setError(error.message);
    }
  };

  const handleDelete = async () => {
    if (!confirm('确定要删除这个话题吗？')) return;
    try {
      await api.request<any>(`/topics/${id}`, {
        method: 'DELETE',
      });
      window.location.href = '/topics';
    } catch (error: any) {
      setError(error.message);
    }
  };

  const canEdit = () => {
    if (!isLoggedIn || !topic) return false;
    if (user?.role === 'admin') return true;
    if (topic.author_id === user?.id) return true;
    const collab = topic.collaborators?.find((c: any) => c.id === user?.id);
    return collab && collab.can_edit === 1;
  };

  const canDelete = () => {
    if (!isLoggedIn || !topic) return false;
    if (user?.role === 'admin') return true;
    if (topic.author_id === user?.id) return true;
    const collab = topic.collaborators?.find((c: any) => c.id === user?.id);
    return collab && collab.can_delete === 1;
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <p className="mt-4 text-text-muted">加载中...</p>
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="text-6xl mb-4">💬</div>
        <h1 className="text-2xl font-bold text-text-main mb-2">话题未找到</h1>
        <p className="text-text-muted mb-6">抱歉，您查找的话题不存在</p>
        <Link to="/topics" className="text-secondary hover:underline">
          <ArrowLeft size={16} className="inline mr-1" />
          返回话题列表
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link to="/topics" className="inline-flex items-center text-text-muted hover:text-secondary transition">
          <ArrowLeft size={16} className="mr-1" />
          返回话题列表
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-6 text-sm">
          {error}
        </div>
      )}

      {/* Topic Header */}
      <div className="bg-white rounded-2xl p-8 shadow-md border border-border-light mb-6">
        <div className="flex items-start gap-4 mb-6">
          <div className="w-14 h-14 bg-bg-cream rounded-full flex items-center justify-center text-3xl flex-shrink-0">
            {topic.author_avatar || '👤'}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-bold text-text-main mb-2">{topic.title}</h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-text-muted">
              <span className="font-medium text-text-main">{topic.author_name}</span>
              <span>·</span>
              <span>{new Date(topic.created_at).toLocaleDateString('zh-CN')}</span>
              {topic.collaborators?.length > 0 && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-secondary">
                    <Users size={14} />
                    {topic.collaborators.length}人协作
                  </span>
                </>
              )}
              {topic.visibility === 'private' && (
                <span className="inline-flex items-center gap-1 text-red-500">
                  <Lock size={14} />
                  私密
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-6">
          {topic.tags?.split(',').map((tag: string) => (
            <span key={tag} className="inline-flex items-center gap-1 px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">
              <Tag size={12} />
              {tag.trim()}
            </span>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6 text-sm text-text-muted">
            <span className="inline-flex items-center gap-1">
              <Eye size={16} />
              {topic.view_count} 浏览
            </span>
            <button
              onClick={handleLike}
              className={`inline-flex items-center gap-1 transition ${liked ? 'text-red-500' : 'hover:text-red-500'}`}
            >
              <ThumbsUp size={16} />
              {topic.like_count + (liked ? 1 : 0)} 点赞
            </button>
            <span className="inline-flex items-center gap-1">
              <MessageCircle size={16} />
              {topic.comment_count} 评论
            </span>
          </div>

          <div className="flex items-center gap-2">
            {canEdit() && (
              <button
                onClick={() => setShowEdit(!showEdit)}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition text-sm"
              >
                <Edit3 size={14} />
                编辑
              </button>
            )}
            <button
              onClick={() => { setShowVersions(!showVersions); if (!showVersions) loadVersions(); }}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-bg-cream text-text-muted rounded-lg hover:bg-bg-warm transition text-sm"
            >
              <History size={14} />
              历史
            </button>
            {canDelete() && (
              <button
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition text-sm"
              >
                <Trash2 size={14} />
                删除
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Edit Form */}
      {showEdit && (
        <div className="bg-white rounded-2xl p-8 shadow-md border border-border-light mb-6">
          <h3 className="font-bold text-text-main mb-4">编辑话题</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">标题</label>
              <input
                type="text"
                value={editForm.title}
                onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                className="w-full px-4 py-2 border border-border-light rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">摘要</label>
              <input
                type="text"
                value={editForm.summary}
                onChange={e => setEditForm({ ...editForm, summary: e.target.value })}
                className="w-full px-4 py-2 border border-border-light rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">内容</label>
              <textarea
                value={editForm.content}
                onChange={e => setEditForm({ ...editForm, content: e.target.value })}
                rows={10}
                className="w-full px-4 py-2 border border-border-light rounded-lg resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">标签</label>
              <input
                type="text"
                value={editForm.tags}
                onChange={e => setEditForm({ ...editForm, tags: e.target.value })}
                className="w-full px-4 py-2 border border-border-light rounded-lg"
                placeholder="用逗号分隔"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">修改说明</label>
              <input
                type="text"
                value={editForm.changeNote}
                onChange={e => setEditForm({ ...editForm, changeNote: e.target.value })}
                className="w-full px-4 py-2 border border-border-light rounded-lg"
                placeholder="描述本次修改的内容"
              />
            </div>
            <div className="flex gap-2">
              <button onClick={handleEdit} className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-dark transition">
                保存修改
              </button>
              <button onClick={() => setShowEdit(false)} className="px-6 py-2 border border-border-light rounded-lg hover:bg-gray-50">
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Versions */}
      {showVersions && (
        <div className="bg-white rounded-2xl p-8 shadow-md border border-border-light mb-6">
          <h3 className="font-bold text-text-main mb-4">版本历史</h3>
          {versions.length === 0 ? (
            <p className="text-text-muted">暂无版本记录</p>
          ) : (
            <div className="space-y-3">
              {versions.map((v: any) => (
                <div key={v.id} className="flex items-center justify-between p-3 bg-bg-cream rounded-lg">
                  <div>
                    <span className="font-medium">{v.editor_name}</span>
                    <span className="text-sm text-text-muted ml-2">{v.change_note}</span>
                  </div>
                  <span className="text-xs text-text-muted">
                    {new Date(v.created_at).toLocaleString('zh-CN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Topic Content */}
      <div className="bg-white rounded-2xl p-8 shadow-md border border-border-light mb-6">
        <div className="prose prose-slate max-w-none">
          {topic.content?.split('\n\n').map((paragraph: string, index: number) => {
            const isHeading = paragraph.startsWith('一、') || paragraph.startsWith('二、') || paragraph.startsWith('三、') || paragraph.startsWith('四、') || paragraph.startsWith('五、') || paragraph.startsWith('六、');
            const isSubHeading = /^[1-6]\.\s/.test(paragraph);

            if (isHeading) {
              return <h2 key={index} className="text-xl font-bold text-text-main mt-8 mb-4">{paragraph}</h2>;
            }
            if (isSubHeading) {
              return <h3 key={index} className="text-lg font-semibold text-text-main mt-6 mb-3">{paragraph}</h3>;
            }
            if (paragraph.startsWith('- ')) {
              return (
                <ul key={index} className="list-disc list-inside mb-4 space-y-2">
                  {paragraph.split('\n').map((item, i) => (
                    <li key={i} className="text-text-muted leading-relaxed">{item.replace('- ', '')}</li>
                  ))}
                </ul>
              );
            }
            return <p key={index} className="text-text-muted leading-relaxed mb-4">{paragraph}</p>;
          })}
        </div>
      </div>

      {/* Collaborators */}
      {topic.collaborators?.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-md border border-border-light mb-6">
          <h3 className="font-bold text-text-main mb-4 flex items-center gap-2">
            <Users size={18} className="text-primary" />
            协作者
          </h3>
          <div className="flex flex-wrap gap-3">
            {topic.collaborators.map((c: any) => (
              <div key={c.id} className="flex items-center gap-2 px-3 py-2 bg-bg-cream rounded-lg">
                <span>{c.avatar || '👤'}</span>
                <span className="text-sm">{c.nickname || c.username}</span>
                {c.can_edit === 1 && <span className="text-xs text-blue-500">可编辑</span>}
                {c.can_delete === 1 && <span className="text-xs text-red-500">可删除</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comments Section */}
      <div className="bg-white rounded-2xl p-8 shadow-md border border-border-light">
        <h2 className="text-xl font-bold text-text-main mb-6 flex items-center gap-2">
          <MessageCircle size={20} className="text-secondary" />
          讨论 ({topic.comment_count})
        </h2>

        {/* Comment Input */}
        {isLoggedIn ? (
          <div className="flex gap-3 mb-8">
            <div className="w-10 h-10 bg-bg-cream rounded-full flex items-center justify-center text-xl flex-shrink-0">
              {user?.avatar || '😊'}
            </div>
            <div className="flex-1">
              <textarea
                placeholder="分享你的观点..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 bg-bg-warm border border-border-light rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/30 resize-none"
              />
              <div className="flex justify-end mt-2">
                <button
                  onClick={handleComment}
                  className="px-6 py-2 bg-secondary text-white rounded-lg hover:bg-secondary-light transition font-medium"
                >
                  <Send size={16} className="inline mr-1" />
                  发表评论
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 mb-8 bg-bg-cream rounded-xl">
            <p className="text-text-muted mb-2">登录后即可参与讨论</p>
            <Link to="/login" className="text-primary hover:underline font-medium">
              立即登录
            </Link>
          </div>
        )}

        {/* Comments List */}
        <div className="space-y-2">
          {comments.map(comment => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </div>

        {comments.length === 0 && (
          <div className="text-center py-8">
            <div className="text-4xl mb-2">💬</div>
            <p className="text-text-muted">还没有评论，来发表第一个观点吧！</p>
          </div>
        )}
      </div>
    </div>
  );
}
