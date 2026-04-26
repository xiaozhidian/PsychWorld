import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Tag, User, Calendar, Eye, FileText, Download } from 'lucide-react';
import { api } from '../services/api';
import BookReader from '../components/BookReader';

export default function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [book, setBook] = useState<any>(null);
  const [relatedBooks, setRelatedBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReader, setShowReader] = useState(false);

  useEffect(() => {
    if (id) {
      loadBook();
    }
  }, [id]);

  const loadBook = async () => {
    setLoading(true);
    try {
      const response = await api.getBook(id!);
      if (response.success) {
        setBook(response.data);
        if (response.data.category_id) {
          loadRelatedBooks(response.data.category_id, response.data.id);
        }
      }
    } catch (error) {
      console.error('Load book error:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRelatedBooks = async (categoryId: string, currentBookId: string) => {
    try {
      const response = await api.getBooks({
        page: 1,
        limit: 10,
        category: categoryId,
      });
      if (response.success) {
        const filtered = (response.data || []).filter((b: any) => b.id !== currentBookId);
        setRelatedBooks(filtered.slice(0, 4));
      }
    } catch (error) {
      console.error('Load related books error:', error);
    }
  };

  const getFileTypeLabel = () => {
    const ext = book?.file_path?.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return 'PDF';
    if (ext === 'epub') return 'EPUB';
    if (ext === 'txt') return 'TXT';
    return '文本';
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <p className="mt-4 text-text-muted">加载中...</p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="text-6xl mb-4">📖</div>
        <h1 className="text-2xl font-bold text-text-main mb-2">书籍未找到</h1>
        <p className="text-text-muted mb-6">抱歉，您查找的书籍不存在</p>
        <Link to="/books" className="inline-flex items-center text-primary hover:underline">
          <ArrowLeft size={16} className="mr-1" />
          返回书籍列表
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {showReader && <BookReader book={book} onClose={() => setShowReader(false)} />}

      {/* Breadcrumb */}
      <div className="mb-6">
        <Link to="/books" className="inline-flex items-center text-text-muted hover:text-primary transition">
          <ArrowLeft size={16} className="mr-1" />
          返回典籍列表
        </Link>
      </div>

      {/* Book Header */}
      <div className="bg-white rounded-2xl p-8 shadow-md border border-border-light mb-8">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-shrink-0">
            <div className="w-32 h-40 bg-bg-cream rounded-xl flex items-center justify-center text-6xl shadow-inner">
              {book.cover || '📖'}
            </div>
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-primary/10 text-primary text-sm rounded-full">
                {book.category_name || '心理学'}
              </span>
              <span className="px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">
                {book.era || '未知年代'}
              </span>
              {book.file_path && (
                <span className="px-3 py-1 bg-blue-100 text-blue-600 text-sm rounded-full flex items-center gap-1">
                  <FileText size={12} />
                  {getFileTypeLabel()}
                </span>
              )}
            </div>

            <h1 className="text-3xl font-bold text-text-main mb-2">{book.title}</h1>

            <div className="flex flex-wrap items-center gap-4 text-text-muted mb-4">
              <div className="flex items-center gap-1">
                <User size={16} />
                <span>{book.author}</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar size={16} />
                <span>{book.era || '未知年代'}</span>
              </div>
              <div className="flex items-center gap-1">
                <Eye size={16} />
                <span>{book.view_count || 0} 浏览</span>
              </div>
            </div>

            <p className="text-text-muted leading-relaxed">{book.description}</p>

            <div className="flex flex-wrap gap-2 mt-4">
              {book.tags?.split(',').map((tag: string) => (
                tag.trim() && (
                  <span key={tag} className="inline-flex items-center gap-1 px-3 py-1 bg-bg-cream text-text-muted text-sm rounded-full">
                    <Tag size={12} />
                    {tag.trim()}
                  </span>
                )
              ))}
            </div>

            {/* 阅读/下载按钮 */}
            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => setShowReader(true)}
                className="inline-flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg hover:bg-primary-dark transition font-medium"
              >
                <BookOpen size={18} />
                开始阅读
              </button>
              {book.file_path && (
                <a
                  href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3001'}${book.file_path}`}
                  download
                  className="inline-flex items-center gap-2 px-6 py-2.5 border border-border-light rounded-lg hover:bg-gray-50 transition"
                >
                  <Download size={18} />
                  下载文件
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Book Content */}
      <div className="bg-white rounded-2xl p-8 shadow-md border border-border-light">
        <h2 className="text-xl font-bold text-text-main mb-6 flex items-center gap-2">
          <BookOpen size={20} className="text-primary" />
          内容导读
        </h2>
        <div className="prose prose-slate max-w-none">
          {book.content?.split('\n\n').map((paragraph: string, index: number) => {
            const isHeading = paragraph.startsWith('一、') ||
              paragraph.startsWith('二、') ||
              paragraph.startsWith('三、') ||
              paragraph.startsWith('四、') ||
              paragraph.startsWith('五、') ||
              paragraph.startsWith('1. ') ||
              paragraph.startsWith('2. ') ||
              paragraph.startsWith('3. ') ||
              paragraph.startsWith('4. ');

            if (isHeading) {
              return <h3 key={index} className="text-lg font-bold text-text-main mt-6 mb-3">{paragraph}</h3>;
            }

            if (paragraph.startsWith('- ')) {
              return (
                <ul key={index} className="list-disc list-inside mb-4 space-y-1">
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

      {/* Related Books */}
      {relatedBooks.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-bold text-text-main mb-4">同分类其他书籍</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {relatedBooks.map((b: any) => (
              <Link
                key={b.id}
                to={`/books/${b.id}`}
                className="flex items-center gap-4 bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition border border-border-light"
              >
                <div className="text-3xl">{b.cover || '📖'}</div>
                <div>
                  <h3 className="font-medium text-text-main hover:text-primary transition">{b.title}</h3>
                  <p className="text-sm text-text-muted">{b.author}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
