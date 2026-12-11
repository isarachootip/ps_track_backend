export type StoredTaskStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type EffectiveTaskStatus = StoredTaskStatus | 'overdue';
export type TaskStatusFilter = EffectiveTaskStatus | 'all';

export interface AuthUser {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface AdminTaskRow {
  id: string;
  title: string;
  description: string | null;
  userEmail: string;
  status: StoredTaskStatus;
  effectiveStatus: EffectiveTaskStatus;
  scheduledDate: string | null;
  startMinutes: number | null;
  endMinutes: number | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTasksResponse {
  items: AdminTaskRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminSummary {
  total: number;
  open: number;
  inProgress: number;
  overdue: number;
  completed: number;
  cancelled: number;
  userCount: number;
}

export interface AdminUser {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  taskCount: number;
  createdAt: string;
}

export interface AdminTaskQuery {
  status: TaskStatusFilter;
  userEmail: string;
  search: string;
  fromDate: string;
  toDate: string;
  page: number;
  pageSize: number;
}
