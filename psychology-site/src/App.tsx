import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import BooksPage from './pages/BooksPage';
import BookDetailPage from './pages/BookDetailPage';
import TopicsPage from './pages/TopicsPage';
import TopicDetailPage from './pages/TopicDetailPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/*" element={<AdminPage />} />
        <Route path="/" element={<Layout><HomePage /></Layout>} />
        <Route path="/books" element={<Layout><BooksPage /></Layout>} />
        <Route path="/books/:id" element={<Layout><BookDetailPage /></Layout>} />
        <Route path="/topics" element={<Layout><TopicsPage /></Layout>} />
        <Route path="/topics/:id" element={<Layout><TopicDetailPage /></Layout>} />
        <Route path="/profile" element={<Layout><ProfilePage /></Layout>} />
      </Routes>
    </AuthProvider>
  );
}
