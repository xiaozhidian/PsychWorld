import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen, ChevronRight } from 'lucide-react';
import { api } from '../services/api';

interface Book {
  id: string;
  title: string;
  author: string;
  era: string;
  description: string;
  cover: string;
  tags: string;
  view_count: number;
}

interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
  books: Book[];
}

export default function BooksPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // 获取分类列表
      const catResponse = await api.getCategories();
      let cats: Category[] = [];
      if (catResponse.success) {
        cats = catResponse.data || [];
      }

      // 获取所有书籍
      const bookResponse = await api.getBooks({ page: 1, limit: 100 });
      let books: Book[] = [];
      if (bookResponse.success) {
        books = bookResponse.data || [];
      }

      setAllBooks(books);

      // 将书籍按分类组织
      const categoriesWithBooks = cats.map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        description: cat.description,
        icon: cat.icon || 'BookOpen',
        books: books.filter((book: any) => book.category_id === cat.id),
      }));

      setCategories(categoriesWithBooks);
    } catch (error) {
      console.error('Load books data error:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCategories = categories.map(category => ({
    ...category,
    books: category.books.filter(book =>
      (selectedCategory === null || selectedCategory === category.id) &&
      (searchQuery === '' ||
        book.title.includes(searchQuery) ||
        book.author.includes(searchQuery) ||
        book.description.includes(searchQuery) ||
        (book.tags && book.tags.includes(searchQuery)))
    )
  })).filter(category => category.books.length > 0);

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
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-main mb-2">心理学典籍</h1>
        <p className="text-text-muted">
          汇集古今中外心理学经典，从哲学思辨到科学实证，探索人类心灵的奥秘
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-8">
        <div className="relative max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={20} />
          <input
            type="text"
            placeholder="搜索书名、作者、标签..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-border-light rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2 mb-8">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            selectedCategory === null
              ? 'bg-primary text-white'
              : 'bg-white text-text-muted hover:bg-bg-cream border border-border-light'
          }`}
        >
          全部
        </button>
        {categories.map(category => (
          <button
            key={category.id}
            onClick={() => setSelectedCategory(category.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              selectedCategory === category.id
                ? 'bg-primary text-white'
                : 'bg-white text-text-muted hover:bg-bg-cream border border-border-light'
            }`}
          >
            {category.name}
          </button>
        ))}
      </div>

      {/* Books Grid */}
      <div className="space-y-10">
        {filteredCategories.map(category => (
          <div key={category.id}>
            <div className="flex items-center space-x-2 mb-4">
              <BookOpen size={20} className="text-primary" />
              <h2 className="text-xl font-bold text-text-main">{category.name}</h2>
              <span className="text-sm text-text-muted">({category.books.length}本)</span>
            </div>
            <p className="text-text-muted text-sm mb-4">{category.description}</p>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {category.books.map(book => (
                <Link
                  key={book.id}
                  to={`/books/${book.id}`}
                  className="group bg-white rounded-xl p-6 shadow-sm hover:shadow-lg transition-all duration-300 border border-border-light"
                >
                  <div className="flex items-start space-x-4">
                    <div className="text-4xl flex-shrink-0">{book.cover || '📖'}</div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-text-main mb-1 group-hover:text-primary transition truncate">
                        {book.title}
                      </h3>
                      <p className="text-sm text-text-muted mb-2">{book.author}</p>
                      <p className="text-sm text-text-muted line-clamp-2 mb-3">
                        {book.description}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {book.tags?.split(',').map(tag => (
                          tag.trim() && (
                            <span
                              key={tag}
                              className="px-2 py-0.5 bg-bg-cream text-text-muted text-xs rounded-full"
                            >
                              {tag.trim()}
                            </span>
                          )
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center text-primary text-sm font-medium opacity-0 group-hover:opacity-100 transition">
                    <span>阅读更多</span>
                    <ChevronRight size={16} className="ml-1" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      {filteredCategories.length === 0 && (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🔍</div>
          <p className="text-text-muted text-lg">没有找到匹配的书籍</p>
          <p className="text-text-muted text-sm mt-2">尝试使用其他关键词搜索</p>
        </div>
      )}
    </div>
  );
}
