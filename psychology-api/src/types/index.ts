export interface User {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  nickname: string | null;
  avatar: string | null;
  bio: string | null;
  role: 'user' | 'admin';
  status: 'active' | 'inactive' | 'banned';
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  era: string;
  category_id: string;
  description: string;
  cover: string;
  content: string;
  file_path: string | null;
  file_type: string | null;
  tags: string;
  status: 'published' | 'draft' | 'archived';
  view_count: number;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface BookCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
  created_at: string;
}

export interface Topic {
  id: string;
  title: string;
  author_id: string;
  summary: string;
  content: string;
  tags: string;
  status: 'open' | 'closed' | 'archived';
  view_count: number;
  like_count: number;
  comment_count: number;
  is_editable: number;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  topic_id: string;
  parent_id: string | null;
  author_id: string;
  content: string;
  highlight_text: string | null;
  like_count: number;
  created_at: string;
  updated_at: string;
}

export interface ReadingHistory {
  id: string;
  user_id: string;
  book_id: string;
  progress: number;
  last_position: number;
  created_at: string;
  updated_at: string;
}

export interface BrowsingHistory {
  id: string;
  user_id: string;
  item_type: 'book' | 'topic';
  item_id: string;
  action: 'view' | 'search' | 'like' | 'comment';
  created_at: string;
}

export interface AdminLog {
  id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  ip_address: string;
  created_at: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface JwtPayload {
  userId: string;
  username: string;
  role: string;
  type: 'access' | 'refresh';
}
