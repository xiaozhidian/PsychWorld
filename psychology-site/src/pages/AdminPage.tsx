import { useState, useEffect } from 'react';
import { Link, Routes, Route, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, BookOpen, MessageCircle, Users, Settings,
  FileText, BarChart3, Shield, ChevronLeft, ChevronRight, Upload, Edit, Trash2,
  Eye, Lock, Unlock, Search, Plus, X, Tag, FolderOpen
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { logout } = useAuth();

  const navItems = [
    { path: '/admin', label: '仪表盘', icon: LayoutDashboard },
    { path: '/admin/books', label: '书籍管理', icon: BookOpen },
    { path: '/admin/topics', label: '话题管理', icon: MessageCircle },
    { path: '/admin/users', label: '用户管理', icon: Users },
    { path: '/admin/categories', label: '分类管理', icon: FolderOpen },
    { path: '/admin/settings', label: '系统设置', icon: Settings },
    { path: '/admin/logs', label: '操作日志', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-primary text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-2">
              <Shield size={24} />
              <span className="font-bold">管理后台</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/" className="text-white/80 hover:text-white text-sm">
                返回网站
              </Link>
              <button onClick={logout} className="text-white/80 hover:text-white text-sm">
                退出
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid md:grid-cols-5 gap-8">
          <div className="md:col-span-1">
            <nav className="space-y-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-3 px-4 py-2 rounded-lg text-sm transition ${isActive
                        ? 'bg-primary text-white'
                        : 'text-text-muted hover:bg-white'
                      }`}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="md:col-span-4">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function Pagination({ page, totalPages, onPageChange }: { page: number; totalPages: number; onPageChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center space-x-2 mt-4">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="p-2 rounded-lg border border-border-light disabled:opacity-50 hover:bg-gray-50"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="text-sm text-text-muted">
        第 {page} / {totalPages} 页
      </span>
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="p-2 rounded-lg border border-border-light disabled:opacity-50 hover:bg-gray-50"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

function Dashboard() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await api.getDashboard();
      if (response.success) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Load dashboard error:', error);
    }
  };

  if (!stats) {
    return <div className="text-center py-8">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-text-main">仪表盘</h2>

      <div className="grid md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-muted">总用户数</p>
              <p className="text-2xl font-bold text-text-main">{stats.stats.totalUsers}</p>
            </div>
            <Users size={24} className="text-primary" />
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-muted">总书籍数</p>
              <p className="text-2xl font-bold text-text-main">{stats.stats.totalBooks}</p>
            </div>
            <BookOpen size={24} className="text-secondary" />
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-muted">总话题数</p>
              <p className="text-2xl font-bold text-text-main">{stats.stats.totalTopics}</p>
            </div>
            <MessageCircle size={24} className="text-green-500" />
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text-muted">总评论数</p>
              <p className="text-2xl font-bold text-text-main">{stats.stats.totalComments}</p>
            </div>
            <BarChart3 size={24} className="text-purple-500" />
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="font-bold text-text-main mb-4">最近注册用户</h3>
          <div className="space-y-3">
            {stats.recentUsers?.map((user: any) => (
              <div key={user.id} className="flex items-center justify-between py-2 border-b border-border-light last:border-0">
                <div>
                  <span className="font-medium">{user.nickname || user.username}</span>
                  <span className="text-sm text-text-muted ml-2">{user.email}</span>
                </div>
                <span className="text-xs text-text-muted">
                  {new Date(user.created_at).toLocaleDateString('zh-CN')}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="font-bold text-text-main mb-4">最近话题</h3>
          <div className="space-y-3">
            {stats.recentTopics?.map((topic: any) => (
              <div key={topic.id} className="flex items-center justify-between py-2 border-b border-border-light last:border-0">
                <div>
                  <span className="font-medium">{topic.title}</span>
                  <span className="text-sm text-text-muted ml-2">by {topic.author_name}</span>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${topic.status === 'open' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
                  }`}>
                  {topic.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BookManagement() {
  const [books, setBooks] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [editingBook, setEditingBook] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadBooks();
    loadCategories();
  }, [pagination.page, statusFilter]);

  const loadBooks = async () => {
    try {
      const response = await api.getAdminBooks({
        page: pagination.page,
        limit: pagination.limit,
        status: statusFilter || undefined,
        search: search || undefined,
      });
      if (response.success) {
        setBooks(response.data || []);
        setPagination(prev => ({ ...prev, ...response.pagination }));
      }
    } catch (error) {
      console.error('Load books error:', error);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await api.getCategories();
      if (response.success) {
        setCategories(response.data || []);
      }
    } catch (error) {
      console.error('Load categories error:', error);
    }
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    loadBooks();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这本书吗？')) return;
    try {
      await api.deleteBook(id);
      loadBooks();
    } catch (error) {
      console.error('Delete book error:', error);
      alert('删除失败');
    }
  };

  const handleViewDetail = async (id: string) => {
    try {
      const response = await api.getAdminBook(id);
      if (response.success) {
        setShowDetail(response.data);
      }
    } catch (error) {
      console.error('Get book detail error:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-text-main">书籍管理</h2>
        <button
          onClick={() => { setEditingBook(null); setShowForm(true); }}
          className="bg-primary text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-primary-dark transition"
        >
          <Plus size={16} />
          <span>添加书籍</span>
        </button>
      </div>

      <div className="flex items-center space-x-4 bg-white rounded-xl p-4 shadow-sm">
        <div className="flex-1 flex items-center space-x-2">
          <Search size={16} className="text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="搜索书名或作者"
            className="flex-1 outline-none text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPagination(prev => ({ ...prev, page: 1 })); }}
          className="px-3 py-2 border border-border-light rounded-lg text-sm"
        >
          <option value="">全部状态</option>
          <option value="published">已发布</option>
          <option value="draft">草稿</option>
          <option value="archived">已归档</option>
        </select>
        <button
          onClick={handleSearch}
          className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary-dark"
        >
          搜索
        </button>
      </div>

      {showForm && (
        <BookForm
          categories={categories}
          book={editingBook}
          onClose={() => setShowForm(false)}
          onSuccess={() => { loadBooks(); setShowForm(false); }}
        />
      )}

      {showDetail && (
        <BookDetailModal book={showDetail} onClose={() => setShowDetail(null)} />
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">书名</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">作者</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">分类</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">状态</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">浏览</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light">
            {books.map(book => (
              <tr key={book.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{book.cover || '📖'}</span>
                    <span className="font-medium">{book.title}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm">{book.author}</td>
                <td className="px-4 py-3 text-sm">{book.category_name}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${book.status === 'published' ? 'bg-green-100 text-green-600' :
                      book.status === 'draft' ? 'bg-yellow-100 text-yellow-600' :
                        'bg-gray-100 text-gray-600'
                    }`}>
                    {book.status === 'published' ? '已发布' : book.status === 'draft' ? '草稿' : '已归档'}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">{book.view_count}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center space-x-2">
                    <button onClick={() => handleViewDetail(book.id)} className="text-blue-500 hover:text-blue-600" title="查看">
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() => { setEditingBook(book); setShowForm(true); }}
                      className="text-green-500 hover:text-green-600"
                      title="编辑"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(book.id)}
                      className="text-red-500 hover:text-red-600"
                      title="删除"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={page => setPagination(prev => ({ ...prev, page }))}
      />
    </div>
  );
}

function BookDetailModal({ book, onClose }: { book: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold">{book.title}</h3>
            <button onClick={onClose} className="text-text-muted hover:text-text-main"><X size={20} /></button>
          </div>
          <div className="space-y-3 text-sm">
            <p><span className="font-medium">作者：</span>{book.author}</p>
            <p><span className="font-medium">分类：</span>{book.category_name}</p>
            <p><span className="font-medium">年代：</span>{book.era || '-'}</p>
            <p><span className="font-medium">状态：</span>{book.status}</p>
            <p><span className="font-medium">浏览量：</span>{book.view_count}</p>
            <p><span className="font-medium">标签：</span>{book.tags || '-'}</p>
            <p><span className="font-medium">描述：</span>{book.description || '-'}</p>
            <p><span className="font-medium">文件路径：</span>{book.file_path || '-'}</p>
            <p><span className="font-medium">文件类型：</span>{book.file_type || '-'}</p>
            <div className="border-t pt-3 mt-3">
              <p className="font-medium mb-2">内容预览：</p>
              <div className="bg-gray-50 p-3 rounded-lg max-h-40 overflow-y-auto whitespace-pre-wrap">
                {book.content?.substring(0, 500)}...
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BookForm({ categories, book, onClose, onSuccess }: any) {
  const [formData, setFormData] = useState({
    title: book?.title || '',
    author: book?.author || '',
    era: book?.era || '',
    categoryId: book?.category_id || '',
    description: book?.description || '',
    cover: book?.cover || '',
    content: book?.content || '',
    tags: book?.tags || '',
    status: book?.status || 'published',
    filePath: book?.file_path || '',
    fileType: book?.file_type || '',
  });
  const [uploading, setUploading] = useState(false);
  const [uploadInfo, setUploadInfo] = useState<any>(null);
  const [convertStatus, setConvertStatus] = useState<'none' | 'converting' | 'converted' | 'failed'>('none');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    const allowedExts = ['pdf', 'epub', 'mobi', 'txt', 'doc', 'docx'];
    if (!allowedExts.includes(ext || '')) {
      alert('不支持的文件类型，仅支持: PDF, EPUB, MOBI, TXT, DOC, DOCX');
      return;
    }

    setUploading(true);
    setConvertStatus(ext === 'txt' ? 'converting' : 'none');
    try {
      const response = await api.uploadFile(file);
      if (response.success) {
        const data = response.data;
        setUploadInfo(data);
        const finalPath = data.convertedUrl || data.url;
        const finalType = data.convertedType || ext;
        setFormData(prev => ({
          ...prev,
          filePath: finalPath,
          fileType: finalType,
        }));
        if (data.convertedUrl) {
          setConvertStatus('converted');
        } else {
          setConvertStatus('none');
        }
      }
    } catch (error: any) {
      alert('文件上传失败: ' + (error.message || '未知错误'));
      setConvertStatus('failed');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = () => {
    setFormData(prev => ({ ...prev, filePath: '', fileType: '' }));
    setUploadInfo(null);
    setConvertStatus('none');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        categoryId: formData.categoryId,
        filePath: formData.filePath,
        fileType: formData.fileType,
      };
      if (book) {
        await api.updateBook(book.id, payload);
      } else {
        await api.createBook(payload);
      }
      onSuccess();
    } catch (error: any) {
      alert('保存失败: ' + error.message);
    }
  };

  const getFileExt = (path: string) => {
    return path.split('.').pop()?.toLowerCase() || '';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-text-main">{book ? '编辑书籍' : '添加书籍'}</h3>
        <button onClick={onClose} className="text-text-muted hover:text-text-main"><X size={20} /></button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">书名 <span className="text-red-500">*</span></label>
            <input type="text" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">作者 <span className="text-red-500">*</span></label>
            <input type="text" value={formData.author} onChange={e => setFormData({ ...formData, author: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">分类 <span className="text-red-500">*</span></label>
            <select value={formData.categoryId} onChange={e => setFormData({ ...formData, categoryId: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" required>
              <option value="">选择分类</option>
              {categories.map((cat: any) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">年代</label>
            <input type="text" value={formData.era} onChange={e => setFormData({ ...formData, era: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-main mb-1">描述</label>
          <input type="text" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-main mb-1">封面</label>
          <input type="text" value={formData.cover} onChange={e => setFormData({ ...formData, cover: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" placeholder="表情符号或图片URL" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-main mb-1">内容 <span className="text-red-500">*</span></label>
          <textarea value={formData.content} onChange={e => setFormData({ ...formData, content: e.target.value })} rows={6} className="w-full px-3 py-2 border border-border-light rounded-lg resize-none" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-main mb-1">标签</label>
          <input type="text" value={formData.tags} onChange={e => setFormData({ ...formData, tags: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" placeholder="用逗号分隔" />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">状态</label>
            <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg">
              <option value="published">已发布</option>
              <option value="draft">草稿</option>
              <option value="archived">已归档</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">书籍文件</label>
            <div className="flex items-center space-x-2">
              <input type="file" onChange={handleFileUpload} className="hidden" id="book-file" accept=".pdf,.epub,.mobi,.txt,.doc,.docx" />
              <label htmlFor="book-file" className={`flex items-center space-x-2 px-3 py-2 border border-border-light rounded-lg cursor-pointer hover:bg-gray-50 text-sm ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                <Upload size={14} />
                <span>{uploading ? '上传中...' : formData.filePath ? '更换文件' : '上传文件'}</span>
              </label>
              {formData.filePath && (
                <button type="button" onClick={handleRemoveFile} className="text-red-500 hover:text-red-600 text-xs">
                  移除
                </button>
              )}
            </div>
            {formData.filePath && (
              <div className="mt-2 text-xs space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-green-600 font-medium">已上传文件:</span>
                  <span className="text-gray-600 truncate max-w-xs">{uploadInfo?.originalName || formData.filePath.split('/').pop()}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-gray-500">文件类型:</span>
                  <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">{getFileExt(formData.filePath).toUpperCase()}</span>
                </div>
                {convertStatus === 'converted' && (
                  <div className="flex items-center space-x-2">
                    <span className="text-green-500">TXT 已自动转换为 EPUB</span>
                  </div>
                )}
                {convertStatus === 'converting' && (
                  <div className="flex items-center space-x-2">
                    <span className="text-yellow-500">正在转换格式...</span>
                  </div>
                )}
                {uploadInfo?.size && (
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-500">文件大小:</span>
                    <span className="text-gray-600">{(uploadInfo.size / 1024).toFixed(1)} KB</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <button type="submit" className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-dark transition">保存</button>
          <button type="button" onClick={onClose} className="px-6 py-2 border border-border-light rounded-lg hover:bg-gray-50">取消</button>
        </div>
      </form>
    </div>
  );
}

function TopicManagement() {
  const [topics, setTopics] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showDetail, setShowDetail] = useState<any>(null);
  const [showEdit, setShowEdit] = useState<any>(null);

  useEffect(() => {
    loadTopics();
  }, [pagination.page, statusFilter]);

  const loadTopics = async () => {
    try {
      const response = await api.getAdminTopics({
        page: pagination.page,
        limit: pagination.limit,
        status: statusFilter || undefined,
        search: search || undefined,
      });
      if (response.success) {
        setTopics(response.data || []);
        setPagination(prev => ({ ...prev, ...response.pagination }));
      }
    } catch (error) {
      console.error('Load topics error:', error);
    }
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    loadTopics();
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await api.updateTopicStatus(id, status);
      loadTopics();
    } catch (error) {
      console.error('Update topic status error:', error);
      alert('操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个话题吗？')) return;
    try {
      await api.deleteTopic(id);
      loadTopics();
    } catch (error) {
      console.error('Delete topic error:', error);
      alert('删除失败');
    }
  };

  const handleViewDetail = async (id: string) => {
    try {
      const response = await api.getAdminTopic(id);
      if (response.success) {
        setShowDetail(response.data);
      }
    } catch (error) {
      console.error('Get topic detail error:', error);
    }
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-text-main">话题管理</h2>
      </div>

      <div className="flex items-center space-x-4 bg-white rounded-xl p-4 shadow-sm">
        <div className="flex-1 flex items-center space-x-2">
          <Search size={16} className="text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="搜索话题标题"
            className="flex-1 outline-none text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPagination(prev => ({ ...prev, page: 1 })); }}
          className="px-3 py-2 border border-border-light rounded-lg text-sm"
        >
          <option value="">全部状态</option>
          <option value="open">开启</option>
          <option value="closed">关闭</option>
          <option value="archived">已归档</option>
        </select>
        <button
          onClick={handleSearch}
          className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary-dark"
        >
          搜索
        </button>
      </div>

      {showDetail && (
        <TopicDetailModal topic={showDetail} onClose={() => setShowDetail(null)} />
      )}

      {showEdit && (
        <TopicEditModal
          topic={showEdit}
          onClose={() => setShowEdit(null)}
          onSuccess={() => { loadTopics(); setShowEdit(null); }}
        />
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">标题</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">作者</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">状态</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">浏览</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">评论</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light">
            {topics.map(topic => (
              <tr key={topic.id}>
                <td className="px-4 py-3 font-medium max-w-xs truncate">{topic.title}</td>
                <td className="px-4 py-3 text-sm">{topic.author_name}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${topic.status === 'open' ? 'bg-green-100 text-green-600' :
                      topic.status === 'closed' ? 'bg-yellow-100 text-yellow-600' :
                        'bg-gray-100 text-gray-600'
                    }`}>
                    {topic.status === 'open' ? '开启' : topic.status === 'closed' ? '关闭' : '已归档'}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">{topic.view_count}</td>
                <td className="px-4 py-3 text-sm">{topic.comment_count}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center space-x-2">
                    <button onClick={() => handleViewDetail(topic.id)} className="text-blue-500 hover:text-blue-600" title="查看">
                      <Eye size={16} />
                    </button>
                    <button onClick={() => setShowEdit(topic)} className="text-green-500 hover:text-green-600" title="编辑">
                      <Edit size={16} />
                    </button>
                    {topic.status === 'open' ? (
                      <button onClick={() => handleStatusChange(topic.id, 'closed')} className="text-yellow-500 hover:text-yellow-600" title="关闭">
                        <Lock size={16} />
                      </button>
                    ) : (
                      <button onClick={() => handleStatusChange(topic.id, 'open')} className="text-green-500 hover:text-green-600" title="开启">
                        <Unlock size={16} />
                      </button>
                    )}
                    <button onClick={() => handleDelete(topic.id)} className="text-red-500 hover:text-red-600" title="删除">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={page => setPagination(prev => ({ ...prev, page }))}
      />
    </div>
  );
}

function TopicDetailModal({ topic, onClose }: { topic: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold">{topic.title}</h3>
            <button onClick={onClose} className="text-text-muted hover:text-text-main"><X size={20} /></button>
          </div>
          <div className="space-y-3 text-sm">
            <p><span className="font-medium">作者：</span>{topic.author_name}</p>
            <p><span className="font-medium">状态：</span>{topic.status}</p>
            <p><span className="font-medium">浏览量：</span>{topic.view_count}</p>
            <p><span className="font-medium">点赞数：</span>{topic.like_count}</p>
            <p><span className="font-medium">评论数：</span>{topic.comment_count}</p>
            <p><span className="font-medium">标签：</span>{topic.tags || '-'}</p>
            <p><span className="font-medium">可编辑：</span>{topic.is_editable ? '是' : '否'}</p>
            <p><span className="font-medium">可见性：</span>{topic.visibility}</p>
            <div className="border-t pt-3 mt-3">
              <p className="font-medium mb-2">摘要：</p>
              <p className="bg-gray-50 p-3 rounded-lg">{topic.summary || '-'}</p>
            </div>
            <div className="border-t pt-3">
              <p className="font-medium mb-2">内容：</p>
              <div className="bg-gray-50 p-3 rounded-lg max-h-60 overflow-y-auto whitespace-pre-wrap">
                {topic.content}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TopicEditModal({ topic, onClose, onSuccess }: { topic: any; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    title: topic.title || '',
    summary: topic.summary || '',
    content: topic.content || '',
    tags: topic.tags || '',
    status: topic.status || 'open',
    isEditable: topic.is_editable === 1,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateTopic(topic.id, {
        ...formData,
        isEditable: formData.isEditable,
      });
      onSuccess();
    } catch (error: any) {
      alert('更新失败: ' + error.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold">编辑话题</h3>
            <button onClick={onClose} className="text-text-muted hover:text-text-main"><X size={20} /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">标题</label>
              <input type="text" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">摘要</label>
              <textarea value={formData.summary} onChange={e => setFormData({ ...formData, summary: e.target.value })} rows={3} className="w-full px-3 py-2 border border-border-light rounded-lg resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">内容</label>
              <textarea value={formData.content} onChange={e => setFormData({ ...formData, content: e.target.value })} rows={6} className="w-full px-3 py-2 border border-border-light rounded-lg resize-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main mb-1">标签</label>
              <input type="text" value={formData.tags} onChange={e => setFormData({ ...formData, tags: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" placeholder="用逗号分隔" />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-main mb-1">状态</label>
                <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg">
                  <option value="open">开启</option>
                  <option value="closed">关闭</option>
                  <option value="archived">已归档</option>
                </select>
              </div>
              <div className="flex items-center space-x-2 pt-7">
                <input type="checkbox" id="isEditable" checked={formData.isEditable} onChange={e => setFormData({ ...formData, isEditable: e.target.checked })} className="w-4 h-4" />
                <label htmlFor="isEditable" className="text-sm">允许编辑</label>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button type="submit" className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-dark transition">保存</button>
              <button type="button" onClick={onClose} className="px-6 py-2 border border-border-light rounded-lg hover:bg-gray-50">取消</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showDetail, setShowDetail] = useState<any>(null);

  useEffect(() => {
    loadUsers();
  }, [pagination.page, statusFilter]);

  const loadUsers = async () => {
    try {
      const response = await api.getAdminUsers({
        page: pagination.page,
        limit: pagination.limit,
        status: statusFilter || undefined,
        search: search || undefined,
      });
      if (response.success) {
        setUsers(response.data || []);
        setPagination(prev => ({ ...prev, ...response.pagination }));
      }
    } catch (error) {
      console.error('Load users error:', error);
    }
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    loadUsers();
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await api.updateUserStatus(id, status);
      loadUsers();
    } catch (error) {
      console.error('Update user status error:', error);
      alert('操作失败');
    }
  };

  const handleRoleChange = async (id: string, role: string) => {
    if (!confirm(`确定要将该用户设为${role === 'admin' ? '管理员' : '普通用户'}吗？`)) return;
    try {
      await api.updateUserRole(id, role);
      loadUsers();
    } catch (error) {
      console.error('Update user role error:', error);
      alert('操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个用户吗？此操作不可恢复！')) return;
    try {
      await api.deleteUser(id);
      loadUsers();
    } catch (error) {
      console.error('Delete user error:', error);
      alert('删除失败');
    }
  };

  const handleViewDetail = async (id: string) => {
    try {
      const response = await api.getAdminUser(id);
      if (response.success) {
        setShowDetail(response.data);
      }
    } catch (error) {
      console.error('Get user detail error:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-text-main">用户管理</h2>
      </div>

      <div className="flex items-center space-x-4 bg-white rounded-xl p-4 shadow-sm">
        <div className="flex-1 flex items-center space-x-2">
          <Search size={16} className="text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="搜索用户名、邮箱或昵称"
            className="flex-1 outline-none text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPagination(prev => ({ ...prev, page: 1 })); }}
          className="px-3 py-2 border border-border-light rounded-lg text-sm"
        >
          <option value="">全部状态</option>
          <option value="active">正常</option>
          <option value="banned">封禁</option>
          <option value="inactive">未激活</option>
        </select>
        <button
          onClick={handleSearch}
          className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary-dark"
        >
          搜索
        </button>
      </div>

      {showDetail && (
        <UserDetailModal user={showDetail} onClose={() => setShowDetail(null)} />
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">用户</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">邮箱</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">角色</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">状态</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">注册时间</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light">
            {users.map(user => (
              <tr key={user.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-sm">
                      {user.avatar || '👤'}
                    </div>
                    <span className="font-medium">{user.nickname || user.username}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm">{user.email}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    user.role === 'admin' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
                  }`}>
                    {user.role === 'admin' ? '管理员' : '用户'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    user.status === 'active' ? 'bg-green-100 text-green-600' :
                    user.status === 'banned' ? 'bg-red-100 text-red-600' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {user.status === 'active' ? '正常' : user.status === 'banned' ? '封禁' : '未激活'}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">
                  {new Date(user.created_at).toLocaleDateString('zh-CN')}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center space-x-2">
                    <button onClick={() => handleViewDetail(user.id)} className="text-blue-500 hover:text-blue-600" title="查看">
                      <Eye size={16} />
                    </button>
                    {user.role === 'user' ? (
                      <button onClick={() => handleRoleChange(user.id, 'admin')} className="text-purple-500 hover:text-purple-600 text-xs" title="设为管理员">
                        <Shield size={16} />
                      </button>
                    ) : (
                      <button onClick={() => handleRoleChange(user.id, 'user')} className="text-blue-500 hover:text-blue-600 text-xs" title="设为用户">
                        <Users size={16} />
                      </button>
                    )}
                    {user.status === 'active' ? (
                      <button onClick={() => handleStatusChange(user.id, 'banned')} className="text-red-500 hover:text-red-600" title="封禁">
                        <Lock size={16} />
                      </button>
                    ) : (
                      <button onClick={() => handleStatusChange(user.id, 'active')} className="text-green-500 hover:text-green-600" title="解封">
                        <Unlock size={16} />
                      </button>
                    )}
                    <button onClick={() => handleDelete(user.id)} className="text-red-500 hover:text-red-600" title="删除">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={page => setPagination(prev => ({ ...prev, page }))}
      />
    </div>
  );
}

function UserDetailModal({ user, onClose }: { user: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-lg max-w-lg w-full">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold">用户详情</h3>
            <button onClick={onClose} className="text-text-muted hover:text-text-main"><X size={20} /></button>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-2xl">
                {user.avatar || '👤'}
              </div>
              <div>
                <p className="font-bold text-lg">{user.nickname || user.username}</p>
                <p className="text-text-muted">@{user.username}</p>
              </div>
            </div>
            <p><span className="font-medium">邮箱：</span>{user.email}</p>
            <p><span className="font-medium">角色：</span>{user.role === 'admin' ? '管理员' : '普通用户'}</p>
            <p><span className="font-medium">状态：</span>{user.status === 'active' ? '正常' : user.status === 'banned' ? '封禁' : '未激活'}</p>
            <p><span className="font-medium">个人简介：</span>{user.bio || '-'}</p>
            <p><span className="font-medium">注册时间：</span>{new Date(user.created_at).toLocaleString('zh-CN')}</p>
            <p><span className="font-medium">更新时间：</span>{new Date(user.updated_at).toLocaleString('zh-CN')}</p>
            <p><span className="font-medium">最后登录：</span>{user.last_login_at ? new Date(user.last_login_at).toLocaleString('zh-CN') : '从未登录'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CategoryManagement() {
  const [categories, setCategories] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const response = await api.getAdminCategories();
      if (response.success) {
        setCategories(response.data || []);
      }
    } catch (error) {
      console.error('Load categories error:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个分类吗？')) return;
    try {
      await api.deleteCategory(id);
      loadCategories();
    } catch (error) {
      console.error('Delete category error:', error);
      alert('删除失败');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-text-main">分类管理</h2>
        <button
          onClick={() => { setEditingCategory(null); setShowForm(true); }}
          className="bg-primary text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-primary-dark transition"
        >
          <Plus size={16} />
          <span>添加分类</span>
        </button>
      </div>

      {showForm && (
        <CategoryForm
          category={editingCategory}
          onClose={() => setShowForm(false)}
          onSuccess={() => { loadCategories(); setShowForm(false); }}
        />
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">名称</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">描述</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">图标</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">排序</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light">
            {categories.map(category => (
              <tr key={category.id}>
                <td className="px-4 py-3 font-medium">{category.name}</td>
                <td className="px-4 py-3 text-sm">{category.description || '-'}</td>
                <td className="px-4 py-3 text-sm">{category.icon || 'BookOpen'}</td>
                <td className="px-4 py-3 text-sm">{category.sort_order}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => { setEditingCategory(category); setShowForm(true); }}
                      className="text-green-500 hover:text-green-600"
                      title="编辑"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(category.id)}
                      className="text-red-500 hover:text-red-600"
                      title="删除"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CategoryForm({ category, onClose, onSuccess }: any) {
  const [formData, setFormData] = useState({
    name: category?.name || '',
    description: category?.description || '',
    icon: category?.icon || 'BookOpen',
    sortOrder: category?.sort_order || 0,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (category) {
        await api.updateCategory(category.id, formData);
      } else {
        await api.createCategory(formData);
      }
      onSuccess();
    } catch (error: any) {
      alert('保存失败: ' + error.message);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-text-main">{category ? '编辑分类' : '添加分类'}</h3>
        <button onClick={onClose} className="text-text-muted hover:text-text-main"><X size={20} /></button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-main mb-1">名称 <span className="text-red-500">*</span></label>
          <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-main mb-1">描述</label>
          <input type="text" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">图标</label>
            <input type="text" value={formData.icon} onChange={e => setFormData({ ...formData, icon: e.target.value })} className="w-full px-3 py-2 border border-border-light rounded-lg" placeholder="BookOpen" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-1">排序</label>
            <input type="number" value={formData.sortOrder} onChange={e => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 border border-border-light rounded-lg" />
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <button type="submit" className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-dark transition">保存</button>
          <button type="button" onClick={onClose} className="px-6 py-2 border border-border-light rounded-lg hover:bg-gray-50">取消</button>
        </div>
      </form>
    </div>
  );
}

function SystemSettings() {
  const [settings, setSettings] = useState<any[]>([]);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await api.getSettings();
      if (response.success) {
        setSettings(response.data || []);
      }
    } catch (error) {
      console.error('Load settings error:', error);
    }
  };

  const handleUpdate = async (key: string, value: string) => {
    try {
      await api.updateSetting(key, value);
      loadSettings();
    } catch (error) {
      console.error('Update setting error:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-text-main">系统设置</h2>

      <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        {settings.map(setting => (
          <div key={setting.id} className="flex items-center justify-between py-3 border-b border-border-light last:border-0">
            <div>
              <span className="font-medium">{setting.key}</span>
              <p className="text-sm text-text-muted">{setting.description}</p>
            </div>
            <div className="flex items-center space-x-2">
              {setting.key.includes('enabled') ? (
                <button
                  onClick={() => handleUpdate(setting.key, setting.value === 'true' ? 'false' : 'true')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    setting.value === 'true' ? 'bg-primary' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      setting.value === 'true' ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              ) : (
                <input
                  type="text"
                  value={setting.value}
                  onChange={e => handleUpdate(setting.key, e.target.value)}
                  className="px-3 py-1 border border-border-light rounded-lg text-sm"
                />
              )}
            </div>
          </div>
        ))}
        {settings.length === 0 && (
          <p className="text-text-muted text-center py-8">暂无系统设置</p>
        )}
      </div>
    </div>
  );
}

function AdminLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 1 });

  useEffect(() => {
    loadLogs();
  }, [pagination.page]);

  const loadLogs = async () => {
    try {
      const response = await api.getAdminLogs(pagination.page, pagination.limit);
      if (response.success) {
        setLogs(response.data || []);
        setPagination(prev => ({ ...prev, ...response.pagination }));
      }
    } catch (error) {
      console.error('Load logs error:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-text-main">操作日志</h2>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">时间</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">管理员</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">操作</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">目标</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-text-muted">详情</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light">
            {logs.map(log => (
              <tr key={log.id}>
                <td className="px-4 py-3 text-sm">
                  {new Date(log.created_at).toLocaleString('zh-CN')}
                </td>
                <td className="px-4 py-3 text-sm">{log.admin_name}</td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-1 bg-blue-100 text-blue-600 rounded-full">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">{log.target_type}</td>
                <td className="px-4 py-3 text-sm">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={page => setPagination(prev => ({ ...prev, page }))}
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/books" element={<BookManagement />} />
        <Route path="/topics" element={<TopicManagement />} />
        <Route path="/users" element={<UserManagement />} />
        <Route path="/categories" element={<CategoryManagement />} />
        <Route path="/settings" element={<SystemSettings />} />
        <Route path="/logs" element={<AdminLogs />} />
      </Routes>
    </AdminLayout>
  );
}
