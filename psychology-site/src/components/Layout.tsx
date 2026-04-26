import { Link, useLocation } from 'react-router-dom';
import { BookOpen, MessageCircle, Home, Menu, X, User, Shield } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const { user, isLoggedIn, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { path: '/', label: '首页', icon: Home },
    { path: '/books', label: '心理学典籍', icon: BookOpen },
    { path: '/topics', label: '话题讨论', icon: MessageCircle },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-primary text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-2">
              <span className="text-2xl">🧠</span>
              <span className="text-xl font-bold tracking-wide">心理学天地</span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center space-x-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path ||
                  (item.path !== '/' && location.pathname.startsWith(item.path));
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-1 px-4 py-2 rounded-lg transition-all duration-200 ${
                      isActive
                        ? 'bg-white/20 text-white font-medium'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* User Actions */}
            <div className="hidden md:flex items-center space-x-3">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="flex items-center space-x-1 px-3 py-2 bg-white/10 rounded-lg hover:bg-white/20 transition text-sm"
                >
                  <Shield size={16} />
                  <span>管理后台</span>
                </Link>
              )}
              {isLoggedIn ? (
                <div className="flex items-center space-x-3">
                  <Link
                    to="/profile"
                    className="flex items-center space-x-2 px-3 py-2 bg-white/10 rounded-lg hover:bg-white/20 transition"
                  >
                    <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-sm">
                      {user?.avatar || '👤'}
                    </div>
                    <span className="text-sm">{user?.nickname || user?.username}</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="text-white/80 hover:text-white text-sm"
                  >
                    退出
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center space-x-1 px-4 py-2 bg-white text-primary rounded-lg hover:bg-white/90 transition font-medium"
                >
                  <User size={16} />
                  <span>登录</span>
                </Link>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 rounded-lg hover:bg-white/10"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-primary-dark border-t border-white/10">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-4 py-3 ${
                    isActive
                      ? 'bg-white/10 text-white font-medium'
                      : 'text-white/80'
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {isLoggedIn ? (
              <>
                <Link
                  to="/profile"
                  className="flex items-center space-x-2 px-4 py-3 text-white/80"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <User size={18} />
                  <span>个人中心</span>
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="flex items-center space-x-2 px-4 py-3 text-white/80"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Shield size={18} />
                    <span>管理后台</span>
                  </Link>
                )}
                <button
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="flex items-center space-x-2 px-4 py-3 text-white/80 w-full"
                >
                  <X size={18} />
                  <span>退出登录</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="flex items-center space-x-2 px-4 py-3 text-white/80"
                onClick={() => setMobileMenuOpen(false)}
              >
                <User size={18} />
                <span>登录</span>
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-primary-dark text-white/70 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <span className="text-2xl">🧠</span>
                <span className="text-lg font-bold text-white">心理学天地</span>
              </div>
              <p className="text-sm leading-relaxed">
                探索心灵的世界，分享心理学的智慧。我们致力于构建一个开放、包容的心理学学习和交流平台。
              </p>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-4">快速链接</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/books" className="hover:text-white transition">心理学典籍</Link></li>
                <li><Link to="/topics" className="hover:text-white transition">话题讨论</Link></li>
                {isLoggedIn && (
                  <li><Link to="/profile" className="hover:text-white transition">个人中心</Link></li>
                )}
              </ul>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-4">关于我们</h3>
              <p className="text-sm leading-relaxed">
                心理学天地是一个开放的心理学知识共享平台，欢迎所有对心理学感兴趣的朋友参与讨论和贡献。
              </p>
            </div>
          </div>
          <div className="border-t border-white/10 mt-8 pt-6 text-center text-sm">
            <p> 心理学天地 - 探索心灵的世界</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
