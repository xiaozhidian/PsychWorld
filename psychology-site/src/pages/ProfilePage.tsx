import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, BookOpen, History, Settings, LogOut, ChevronRight, Clock, Eye } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'reading' | 'history' | 'settings'>('overview');
  const [profile, setProfile] = useState<any>(null);
  const [readingHistory, setReadingHistory] = useState<any[]>([]);
  const [browsingHistory, setBrowsingHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await api.getProfile();
      if (response.success) {
        setProfile(response.data);
      }
    } catch (error) {
      console.error('Load profile error:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadReadingHistory = async () => {
    try {
      const response = await api.getReadingHistory();
      if (response.success) {
        setReadingHistory(response.data.items || []);
      }
    } catch (error) {
      console.error('Load reading history error:', error);
    }
  };

  const loadBrowsingHistory = async () => {
    try {
      const response = await api.getBrowsingHistory();
      if (response.success) {
        setBrowsingHistory(response.data.items || []);
      }
    } catch (error) {
      console.error('Load browsing history error:', error);
    }
  };

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    if (tab === 'reading') loadReadingHistory();
    if (tab === 'history') loadBrowsingHistory();
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <p className="mt-4 text-text-muted">加载中...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid md:grid-cols-4 gap-8">
        {/* Sidebar */}
        <div className="md:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-border-light p-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center text-4xl mx-auto mb-3">
                {profile?.avatar || '👤'}
              </div>
              <h2 className="font-bold text-text-main">{profile?.nickname || profile?.username}</h2>
              <p className="text-sm text-text-muted">{profile?.email}</p>
              <span className="inline-block mt-2 px-3 py-1 bg-primary/10 text-primary text-xs rounded-full">
                {profile?.role === 'admin' ? '管理员' : '普通用户'}
              </span>
            </div>

            <nav className="space-y-1">
              <button
                onClick={() => handleTabChange('overview')}
                className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-left transition ${
                  activeTab === 'overview' ? 'bg-primary text-white' : 'text-text-muted hover:bg-bg-cream'
                }`}
              >
                <User size={18} />
                <span>概览</span>
              </button>
              <button
                onClick={() => handleTabChange('reading')}
                className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-left transition ${
                  activeTab === 'reading' ? 'bg-primary text-white' : 'text-text-muted hover:bg-bg-cream'
                }`}
              >
                <BookOpen size={18} />
                <span>阅读历史</span>
              </button>
              <button
                onClick={() => handleTabChange('history')}
                className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-left transition ${
                  activeTab === 'history' ? 'bg-primary text-white' : 'text-text-muted hover:bg-bg-cream'
                }`}
              >
                <History size={18} />
                <span>浏览记录</span>
              </button>
              <button
                onClick={() => handleTabChange('settings')}
                className={`w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-left transition ${
                  activeTab === 'settings' ? 'bg-primary text-white' : 'text-text-muted hover:bg-bg-cream'
                }`}
              >
                <Settings size={18} />
                <span>账号设置</span>
              </button>
              <button
                onClick={logout}
                className="w-full flex items-center space-x-3 px-4 py-2 rounded-lg text-left text-red-500 hover:bg-red-50 transition"
              >
                <LogOut size={18} />
                <span>退出登录</span>
              </button>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="md:col-span-3">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm border border-border-light p-6">
                <h3 className="text-lg font-bold text-text-main mb-4">个人信息</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-text-muted">用户名</label>
                    <p className="font-medium">{profile?.username}</p>
                  </div>
                  <div>
                    <label className="text-sm text-text-muted">邮箱</label>
                    <p className="font-medium">{profile?.email}</p>
                  </div>
                  <div>
                    <label className="text-sm text-text-muted">昵称</label>
                    <p className="font-medium">{profile?.nickname || '未设置'}</p>
                  </div>
                  <div>
                    <label className="text-sm text-text-muted">注册时间</label>
                    <p className="font-medium">{new Date(profile?.created_at).toLocaleDateString('zh-CN')}</p>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm text-text-muted">个人简介</label>
                    <p className="font-medium">{profile?.bio || '暂无简介'}</p>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-border-light p-6 text-center">
                  <BookOpen size={24} className="text-primary mx-auto mb-2" />
                  <div className="text-2xl font-bold text-text-main">{readingHistory.length}</div>
                  <div className="text-sm text-text-muted">阅读书籍</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-border-light p-6 text-center">
                  <Eye size={24} className="text-secondary mx-auto mb-2" />
                  <div className="text-2xl font-bold text-text-main">{browsingHistory.length}</div>
                  <div className="text-sm text-text-muted">浏览记录</div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-border-light p-6 text-center">
                  <Clock size={24} className="text-green-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-text-main">
                    {profile?.last_login_at ? new Date(profile.last_login_at).toLocaleDateString('zh-CN') : '从未'}
                  </div>
                  <div className="text-sm text-text-muted">最后登录</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reading' && (
            <div className="bg-white rounded-xl shadow-sm border border-border-light p-6">
              <h3 className="text-lg font-bold text-text-main mb-4">阅读历史</h3>
              {readingHistory.length === 0 ? (
                <div className="text-center py-8 text-text-muted">
                  <BookOpen size={48} className="mx-auto mb-4 opacity-50" />
                  <p>还没有阅读记录</p>
                  <Link to="/books" className="text-primary hover:underline mt-2 inline-block">
                    去浏览书籍 →
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {readingHistory.map((item: any) => (
                    <Link
                      key={item.id}
                      to={`/books/${item.book_id}`}
                      className="flex items-center space-x-4 p-4 bg-bg-cream rounded-lg hover:bg-bg-warm transition"
                    >
                      <div className="text-3xl">{item.cover || '📖'}</div>
                      <div className="flex-1">
                        <h4 className="font-medium text-text-main">{item.book_title}</h4>
                        <p className="text-sm text-text-muted">{item.author}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-text-muted">
                          进度: {Math.round(item.progress * 100)}%
                        </div>
                        <div className="text-xs text-text-muted">
                          {new Date(item.updated_at).toLocaleDateString('zh-CN')}
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-text-muted" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="bg-white rounded-xl shadow-sm border border-border-light p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-text-main">浏览记录</h3>
                <button
                  onClick={async () => {
                    await api.clearBrowsingHistory();
                    setBrowsingHistory([]);
                  }}
                  className="text-sm text-red-500 hover:text-red-600"
                >
                  清空记录
                </button>
              </div>
              {browsingHistory.length === 0 ? (
                <div className="text-center py-8 text-text-muted">
                  <History size={48} className="mx-auto mb-4 opacity-50" />
                  <p>还没有浏览记录</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {browsingHistory.map((item: any) => (
                    <div key={item.id} className="flex items-center space-x-3 p-3 bg-bg-cream rounded-lg">
                      <div className={`w-2 h-2 rounded-full ${
                        item.item_type === 'book' ? 'bg-primary' : 'bg-secondary'
                      }`} />
                      <div className="flex-1">
                        <span className="text-sm font-medium">{item.item_title || '未知内容'}</span>
                        <span className="text-xs text-text-muted ml-2">
                          {item.action === 'view' ? '浏览' : item.action === 'like' ? '点赞' : '评论'}
                        </span>
                      </div>
                      <span className="text-xs text-text-muted">
                        {new Date(item.created_at).toLocaleDateString('zh-CN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <ProfileSettings />
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileSettings() {
  const { user, updateUser } = useAuth();
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleUpdateProfile = async () => {
    try {
      const response = await api.updateProfile({ nickname, bio });
      if (response.success) {
        updateUser({ nickname, bio });
        setMessage('个人资料更新成功');
        setError('');
      }
    } catch (err: any) {
      setError(err.message);
      setMessage('');
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }
    try {
      const response = await api.changePassword(oldPassword, newPassword);
      if (response.success) {
        setMessage('密码修改成功');
        setError('');
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      setError(err.message);
      setMessage('');
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-lg text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-border-light p-6">
        <h3 className="text-lg font-bold text-text-main mb-4">编辑资料</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-main mb-2">昵称</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full px-4 py-2 border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-2">个人简介</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              className="w-full px-4 py-2 border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </div>
          <button
            onClick={handleUpdateProfile}
            className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-dark transition"
          >
            保存修改
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-border-light p-6">
        <h3 className="text-lg font-bold text-text-main mb-4">修改密码</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-main mb-2">原密码</label>
            <input
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full px-4 py-2 border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-2">新密码</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-2 border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-main mb-2">确认新密码</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-2 border border-border-light rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          <button
            onClick={handleChangePassword}
            className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-dark transition"
          >
            修改密码
          </button>
        </div>
      </div>
    </div>
  );
}
