import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MessageCircle, Eye, ThumbsUp, Tag, Users, Plus, X } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TopicsPage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const [topics, setTopics] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    summary: '',
    content: '',
    tags: '',
  });
  const [createError, setCreateError] = useState('');

  const allTags = ['AI', '科技心理', '未来趋势', '儿童教育', '互联网', '数字育儿', '职场', '压力管理', '职业倦怠', '正念', '冥想', '心理健康'];

  useEffect(() => {
    loadTopics();
  }, [pagination.page, selectedTag]);

  const loadTopics = async () => {
    setLoading(true);
    try {
      const response = await api.getTopics({
        page: pagination.page,
        limit: pagination.limit,
        search: searchQuery || undefined,
        tag: selectedTag || undefined,
      });
      if (response.success) {
        setTopics(response.data || []);
        setPagination(prev => ({ ...prev, ...response.pagination }));
      }
    } catch (error) {
      console.error('Load topics error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    loadTopics();
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');

    if (!createForm.title.trim()) {
      setCreateError('请输入话题标题');
      return;
    }
    if (!createForm.content.trim()) {
      setCreateError('请输入话题内容');
      return;
    }

    try {
      const response = await api.createTopic({
        title: createForm.title,
        summary: createForm.summary || createForm.title,
        content: createForm.content,
        tags: createForm.tags,
      });
      if (response.success) {
        setShowCreateForm(false);
        setCreateForm({ title: '', summary: '', content: '', tags: '' });
        loadTopics();
        // 跳转到新创建的话题详情页
        if (response.data?.id) {
          navigate(`/topics/${response.data.id}`);
        }
      } else {
        setCreateError(response.error || '创建失败');
      }
    } catch (error: any) {
      setCreateError(error.message || '创建失败');
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('zh-CN');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-main mb-2">话题讨论</h1>
        <p className="text-text-muted">
          探讨心理学热点话题，分享观点，共同思考。每个人都可以发表话题，参与讨论
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative max-w-xl flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={20} />
            <input
              type="text"
              placeholder="搜索话题、标签..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-4 py-3 bg-white border border-border-light rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary transition"
            />
          </div>
          <button
            onClick={handleSearch}
            className="px-4 py-3 bg-primary text-white rounded-xl hover:bg-primary-dark transition"
          >
            搜索
          </button>
        </div>
      </div>

      {/* Tag Filter */}
      <div className="flex flex-wrap gap-2 mb-8">
        <button
          onClick={() => { setSelectedTag(null); setPagination(prev => ({ ...prev, page: 1 })); }}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            selectedTag === null
              ? 'bg-secondary text-white'
              : 'bg-white text-text-muted hover:bg-bg-cream border border-border-light'
          }`}
        >
          全部
        </button>
        {allTags.map(tag => (
          <button
            key={tag}
            onClick={() => { setSelectedTag(tag); setPagination(prev => ({ ...prev, page: 1 })); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              selectedTag === tag
                ? 'bg-secondary text-white'
                : 'bg-white text-text-muted hover:bg-bg-cream border border-border-light'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Create Topic Form */}
      {showCreateForm && (
        <div className="bg-white rounded-2xl p-8 shadow-md border border-border-light mb-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-text-main">发表新话题</h3>
            <button
              onClick={() => setShowCreateForm(false)}
              className="text-text-muted hover:text-text-main"
            >
              <X size={24} />
            </button>
          </div>

          {createError && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">
              {createError}
            </div>
          )}

          <form onSubmit={handleCreateTopic} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">
                标题 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={createForm.title}
                onChange={e => setCreateForm({ ...createForm, title: e.target.value })}
                className="w-full px-4 py-2 border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary/30"
                placeholder="请输入话题标题"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">摘要</label>
              <input
                type="text"
                value={createForm.summary}
                onChange={e => setCreateForm({ ...createForm, summary: e.target.value })}
                className="w-full px-4 py-2 border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary/30"
                placeholder="简要描述话题内容"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">
                内容 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={createForm.content}
                onChange={e => setCreateForm({ ...createForm, content: e.target.value })}
                rows={8}
                className="w-full px-4 py-2 border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary/30 resize-none"
                placeholder="详细描述你想讨论的内容..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">标签</label>
              <input
                type="text"
                value={createForm.tags}
                onChange={e => setCreateForm({ ...createForm, tags: e.target.value })}
                className="w-full px-4 py-2 border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary/30"
                placeholder="用逗号分隔，如：职场,压力管理,心理健康"
              />
            </div>
            <div className="flex items-center space-x-4">
              <button
                type="submit"
                className="bg-secondary text-white px-6 py-2 rounded-lg hover:bg-secondary-light transition font-medium"
              >
                发表话题
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-6 py-2 border border-border-light rounded-lg hover:bg-gray-50"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Topics List */}
      {loading ? (
        <div className="text-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-secondary mx-auto"></div>
          <p className="mt-4 text-text-muted">加载中...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {topics.map(topic => (
            <Link
              key={topic.id}
              to={`/topics/${topic.id}`}
              className="block bg-white rounded-xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 border border-border-light group"
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-bg-cream rounded-full flex items-center justify-center text-2xl">
                    {topic.author_avatar || '👤'}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold text-text-main mb-2 group-hover:text-secondary transition">
                    {topic.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 text-sm text-text-muted mb-3">
                    <span className="font-medium text-text-main">{topic.author_name || '匿名用户'}</span>
                    <span>·</span>
                    <span>{formatDate(topic.created_at)}</span>
                    {topic.collaborators_count > 0 && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Users size={14} />
                          {topic.collaborators_count}人共编
                        </span>
                      </>
                    )}
                  </div>

                  <p className="text-text-muted leading-relaxed mb-4 line-clamp-2">
                    {topic.summary || topic.content?.substring(0, 200) + '...'}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-2">
                      {topic.tags?.split(',').map((tag: string) => (
                        tag.trim() && (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full"
                          >
                            <Tag size={12} />
                            {tag.trim()}
                          </span>
                        )
                      ))}
                    </div>

                    <div className="flex items-center gap-4 text-sm text-text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Eye size={16} />
                        {topic.view_count}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp size={16} />
                        {topic.like_count}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle size={16} />
                        {topic.comment_count}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center space-x-2 mt-8">
          <button
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
            disabled={pagination.page <= 1}
            className="px-4 py-2 border border-border-light rounded-lg disabled:opacity-50 hover:bg-gray-50"
          >
            上一页
          </button>
          <span className="text-sm text-text-muted">
            第 {pagination.page} / {pagination.totalPages} 页
          </span>
          <button
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
            disabled={pagination.page >= pagination.totalPages}
            className="px-4 py-2 border border-border-light rounded-lg disabled:opacity-50 hover:bg-gray-50"
          >
            下一页
          </button>
        </div>
      )}

      {topics.length === 0 && !loading && (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🔍</div>
          <p className="text-text-muted text-lg">没有找到匹配的话题</p>
          <p className="text-text-muted text-sm mt-2">尝试使用其他关键词搜索，或者发表一个新话题</p>
        </div>
      )}

      {/* Create Topic CTA */}
      <div className="mt-12 bg-secondary/10 rounded-2xl p-8 text-center">
        <div className="text-4xl mb-4">💡</div>
        <h3 className="text-xl font-bold text-text-main mb-2">有新的话题想讨论？</h3>
        <p className="text-text-muted mb-6">
          分享你对心理学问题的思考，与社区成员一起探讨
        </p>
        {isLoggedIn ? (
          <button
            onClick={() => setShowCreateForm(true)}
            className="inline-flex items-center space-x-2 bg-secondary text-white px-6 py-3 rounded-xl font-semibold hover:bg-secondary-light transition shadow-lg"
          >
            <Plus size={20} />
            <span>发表话题</span>
          </button>
        ) : (
          <Link
            to="/login"
            className="inline-flex items-center space-x-2 bg-secondary text-white px-6 py-3 rounded-xl font-semibold hover:bg-secondary-light transition shadow-lg"
          >
            <MessageCircle size={20} />
            <span>登录后发表话题</span>
          </Link>
        )}
      </div>
    </div>
  );
}
