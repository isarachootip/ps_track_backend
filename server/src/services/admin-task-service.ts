import type { PrismaClient } from '@prisma/client';
import {
  computeEffectiveTaskStatus,
  type EffectiveTaskStatus,
  type StoredTaskStatus,
} from '../domain/task-status.js';

export interface AdminTaskFilter {
  status?: EffectiveTaskStatus | 'all';
  userEmail?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  page: number;
  pageSize: number;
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

export interface AdminSummaryDto {
  total: number;
  open: number;
  inProgress: number;
  overdue: number;
  completed: number;
  cancelled: number;
  userCount: number;
}

export interface AdminUserDto {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  taskCount: number;
  createdAt: string;
}

export class AdminTaskService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async listAllTasks(filter: AdminTaskFilter): Promise<{
    items: AdminTaskRow[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const current = this.now();
    const search = filter.search?.trim().toLowerCase();
    const userEmail = filter.userEmail?.trim().toLowerCase();

    const rows = await this.prisma.task.findMany({
      where: {
        deletedAt: null,
        ...(userEmail ? { user: { email: userEmail } } : {}),
        ...(filter.fromDate || filter.toDate
          ? {
              scheduledDate: {
                ...(filter.fromDate ? { gte: filter.fromDate } : {}),
                ...(filter.toDate ? { lte: filter.toDate } : {}),
              },
            }
          : {}),
      },
      include: { user: { select: { email: true } } },
      orderBy: [{ updatedAt: 'desc' }],
    });

    const enriched: AdminTaskRow[] = rows
      .map((row) => {
        const effectiveStatus = computeEffectiveTaskStatus(
          {
            status: row.status,
            scheduledDate: row.scheduledDate,
            startMinutes: row.startMinutes,
          },
          current,
        );
        return {
          id: row.id,
          title: row.title,
          description: row.description,
          userEmail: row.user.email,
          status: row.status,
          effectiveStatus,
          scheduledDate: row.scheduledDate,
          startMinutes: row.startMinutes,
          endMinutes: row.endMinutes,
          completedAt: row.completedAt?.toISOString() ?? null,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
        };
      })
      .filter((item) => {
        if (filter.status && filter.status !== 'all' && item.effectiveStatus !== filter.status) {
          return false;
        }
        if (search) {
          const hay = `${item.title} ${item.description ?? ''} ${item.userEmail}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

    const total = enriched.length;
    const start = (filter.page - 1) * filter.pageSize;
    return {
      items: enriched.slice(start, start + filter.pageSize),
      total,
      page: filter.page,
      pageSize: filter.pageSize,
    };
  }

  async getTaskSummary(): Promise<AdminSummaryDto> {
    const current = this.now();
    const [tasks, userCount] = await Promise.all([
      this.prisma.task.findMany({
        where: { deletedAt: null },
        select: { status: true, scheduledDate: true, startMinutes: true },
      }),
      this.prisma.user.count(),
    ]);

    const summary: AdminSummaryDto = {
      total: tasks.length,
      open: 0,
      inProgress: 0,
      overdue: 0,
      completed: 0,
      cancelled: 0,
      userCount,
    };

    for (const task of tasks) {
      const effective = computeEffectiveTaskStatus(task, current);
      if (effective === 'open') summary.open += 1;
      else if (effective === 'in_progress') summary.inProgress += 1;
      else if (effective === 'overdue') summary.overdue += 1;
      else if (effective === 'completed') summary.completed += 1;
      else if (effective === 'cancelled') summary.cancelled += 1;
    }

    return summary;
  }

  async listUsers(): Promise<AdminUserDto[]> {
    const users = await this.prisma.user.findMany({
      orderBy: { email: 'asc' },
      include: {
        _count: {
          select: { tasks: { where: { deletedAt: null } } },
        },
      },
    });
    return users.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      taskCount: u._count.tasks,
      createdAt: u.createdAt.toISOString(),
    }));
  }
}
