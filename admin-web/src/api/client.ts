import type {
  AdminSummary,
  AdminTaskQuery,
  AdminTasksResponse,
  AdminUser,
  AuthSessionResponse,
} from './types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export class AdminApiClient {
  private accessToken: string | null = null;

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  async requestOtp(email: string): Promise<{ email: string; ttlSeconds: number }> {
    return this.request('/api/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async verifyOtp(email: string, code: string): Promise<AuthSessionResponse> {
    const res = await this.request<AuthSessionResponse>('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
    this.accessToken = res.accessToken;
    return res;
  }

  async refresh(): Promise<AuthSessionResponse> {
    const res = await this.request<AuthSessionResponse>('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    this.accessToken = res.accessToken;
    return res;
  }

  async logout(): Promise<void> {
    try {
      await this.request('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({}),
      });
    } finally {
      this.accessToken = null;
    }
  }

  async getSummary(): Promise<AdminSummary> {
    return this.authRequest<AdminSummary>('/api/admin/summary');
  }

  async getUsers(): Promise<{ users: AdminUser[] }> {
    return this.authRequest<{ users: AdminUser[] }>('/api/admin/users');
  }

  async getTasks(query: AdminTaskQuery): Promise<AdminTasksResponse> {
    const params = new URLSearchParams();
    params.set('status', query.status);
    params.set('page', String(query.page));
    params.set('pageSize', String(query.pageSize));
    if (query.userEmail) params.set('userEmail', query.userEmail);
    if (query.search.trim()) params.set('search', query.search.trim());
    if (query.fromDate) params.set('fromDate', query.fromDate);
    if (query.toDate) params.set('toDate', query.toDate);
    return this.authRequest<AdminTasksResponse>(`/api/admin/tasks?${params.toString()}`);
  }

  private async authRequest<T>(path: string): Promise<T> {
    try {
      return await this.request<T>(path, {
        headers: this.accessToken
          ? { Authorization: `Bearer ${this.accessToken}` }
          : {},
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        const refreshed = await this.refresh();
        return this.request<T>(path, {
          headers: { Authorization: `Bearer ${refreshed.accessToken}` },
        });
      }
      throw err;
    }
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
    const text = await response.text();
    const parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    if (!response.ok) {
      throw new ApiClientError(
        response.status,
        String(parsed.error ?? 'API_ERROR'),
        String(parsed.message ?? 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์'),
      );
    }
    return parsed as T;
  }
}

export const adminApi = new AdminApiClient();
