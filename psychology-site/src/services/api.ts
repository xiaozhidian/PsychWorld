const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

class ApiService {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('accessToken', token);
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('accessToken');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const contentType = response.headers.get('content-type');
      if (!contentType?.includes('application/json')) {
        throw new Error('服务器返回非 JSON 响应，请检查服务是否正常运行');
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      return data;
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('网络连接失败，请检查后端服务是否已启动');
      }
      throw error;
    }
  }

  // Auth
  async login(username: string, password: string) {
    const data = await this.request<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (data.success && data.data.accessToken) {
      this.setToken(data.data.accessToken);
      localStorage.setItem('refreshToken', data.data.refreshToken);
      localStorage.setItem('user', JSON.stringify(data.data.user));
    }
    return data;
  }

  async register(username: string, email: string, password: string, nickname?: string): Promise<any> {
    return this.request<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, nickname }),
    });
  }

  async refreshToken(refreshToken: string): Promise<any> {
    return this.request<any>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  }

  // User
  async getProfile(): Promise<any> {
    return this.request<any>('/users/profile');
  }

  async updateProfile(profile: { nickname?: string; bio?: string; avatar?: string }): Promise<any> {
    return this.request<any>('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<any> {
    return this.request<any>('/users/password', {
      method: 'PUT',
      body: JSON.stringify({ oldPassword, newPassword }),
    });
  }

  async getReadingHistory(page = 1, limit = 20): Promise<any> {
    return this.request<any>(`/users/reading-history?page=${page}&limit=${limit}`);
  }

  async getBrowsingHistory(page = 1, limit = 20): Promise<any> {
    return this.request<any>(`/users/browsing-history?page=${page}&limit=${limit}`);
  }

  async clearBrowsingHistory(): Promise<any> {
    return this.request<any>('/users/browsing-history', {
      method: 'DELETE',
    });
  }

  // Books
  async getBooks(params?: { page?: number; limit?: number; category?: string; search?: string }): Promise<any> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.category) query.set('category', params.category);
    if (params?.search) query.set('search', params.search);
    return this.request<any>(`/books?${query.toString()}`);
  }

  async getBook(id: string): Promise<any> {
    return this.request<any>(`/books/${id}`);
  }

  async getCategories(): Promise<any> {
    return this.request<any>('/books/categories');
  }

  async saveReadingProgress(bookId: string, progress: number, lastPosition: number): Promise<any> {
    return this.request<any>(`/books/${bookId}/read`, {
      method: 'POST',
      body: JSON.stringify({ progress, lastPosition }),
    });
  }

  // Topics
  async getTopics(params?: { page?: number; limit?: number; tag?: string; search?: string }): Promise<any> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.tag) query.set('tag', params.tag);
    if (params?.search) query.set('search', params.search);
    return this.request<any>(`/topics?${query.toString()}`);
  }

  async getTopic(id: string): Promise<any> {
    return this.request<any>(`/topics/${id}`);
  }

  async getTopicComments(id: string, page = 1, limit = 50): Promise<any> {
    return this.request<any>(`/topics/${id}/comments?page=${page}&limit=${limit}`);
  }

  async createTopic(topic: { title: string; summary: string; content: string; tags?: string }): Promise<any> {
    return this.request<any>('/topics', {
      method: 'POST',
      body: JSON.stringify(topic),
    });
  }

  async createComment(topicId: string, content: string, parentId?: string, highlightText?: string): Promise<any> {
    return this.request<any>(`/topics/${topicId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, parentId, highlightText }),
    });
  }

  async likeTopic(id: string): Promise<any> {
    return this.request<any>(`/topics/${id}/like`, {
      method: 'POST',
    });
  }

  // Admin
  async getDashboard(): Promise<any> {
    return this.request<any>('/admin/dashboard');
  }

  async getAdminUsers(params?: { page?: number; limit?: number; search?: string; status?: string }): Promise<any> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    return this.request<any>(`/admin/users?${query.toString()}`);
  }

  async getAdminUser(id: string): Promise<any> {
    return this.request<any>(`/admin/users/${id}`);
  }

  async updateUserStatus(id: string, status: string): Promise<any> {
    return this.request<any>(`/admin/users/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  async updateUserRole(id: string, role: string): Promise<any> {
    return this.request<any>(`/admin/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  }

  async deleteUser(id: string): Promise<any> {
    return this.request<any>(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  }

  async getAdminBooks(params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<any> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    return this.request<any>(`/admin/books?${query.toString()}`);
  }

  async getAdminBook(id: string): Promise<any> {
    return this.request<any>(`/admin/books/${id}`);
  }

  async createBook(book: any): Promise<any> {
    return this.request<any>('/admin/books', {
      method: 'POST',
      body: JSON.stringify(book),
    });
  }

  async createBookWithFile(formData: FormData): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/admin/books-with-file`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.getToken() || ''}`,
      },
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    return data;
  }

  async updateBook(id: string, book: any): Promise<any> {
    return this.request<any>(`/admin/books/${id}`, {
      method: 'PUT',
      body: JSON.stringify(book),
    });
  }

  async deleteBook(id: string): Promise<any> {
    return this.request<any>(`/admin/books/${id}`, {
      method: 'DELETE',
    });
  }

  async getAdminTopics(params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<any> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    return this.request<any>(`/admin/topics?${query.toString()}`);
  }

  async getAdminTopic(id: string): Promise<any> {
    return this.request<any>(`/admin/topics/${id}`);
  }

  async updateTopic(id: string, topic: any): Promise<any> {
    return this.request<any>(`/admin/topics/${id}`, {
      method: 'PUT',
      body: JSON.stringify(topic),
    });
  }

  async updateTopicStatus(id: string, status: string): Promise<any> {
    return this.request<any>(`/admin/topics/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  async deleteTopic(id: string): Promise<any> {
    return this.request<any>(`/admin/topics/${id}`, {
      method: 'DELETE',
    });
  }

  async getAdminCategories(): Promise<any> {
    return this.request<any>('/admin/categories');
  }

  async createCategory(category: { name: string; description?: string; icon?: string; sortOrder?: number }): Promise<any> {
    return this.request<any>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(category),
    });
  }

  async updateCategory(id: string, category: { name?: string; description?: string; icon?: string; sortOrder?: number }): Promise<any> {
    return this.request<any>(`/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(category),
    });
  }

  async deleteCategory(id: string): Promise<any> {
    return this.request<any>(`/admin/categories/${id}`, {
      method: 'DELETE',
    });
  }

  async getSettings(): Promise<any> {
    return this.request<any>('/admin/settings');
  }

  async updateSetting(key: string, value: string): Promise<any> {
    return this.request<any>(`/admin/settings/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ value }),
    });
  }

  async getAdminLogs(page = 1, limit = 50): Promise<any> {
    return this.request<any>(`/admin/logs?page=${page}&limit=${limit}`);
  }

  async uploadFile(file: File): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE_URL}/upload/books`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.getToken() || ''}`,
      },
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    return data;
  }
}

export const api = new ApiService();
