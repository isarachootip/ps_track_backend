import type { Note, PrismaClient, Task } from '@prisma/client';
import { z } from 'zod';
import { deriveStatusFromLegacy } from '../domain/task-status.js';

export const syncTaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  scheduledDate: z.string().nullable().optional(),
  startMinutes: z.number().int().min(0).max(1439).nullable().optional(),
  endMinutes: z.number().int().min(1).max(1440).nullable().optional(),
  repeatRule: z.string().default('none'),
  repeatEndDate: z.string().nullable().optional(),
  repeatWeekdays: z.string().nullable().optional(),
  recurrenceGroupId: z.string().nullable().optional(),
  reminderOffsetMinutes: z.number().int().nullable().optional(),
  notificationId: z.number().int().default(0),
  status: z.enum(['open', 'in_progress', 'completed', 'cancelled']).optional(),
  isCompleted: z.boolean().default(false),
  completedAt: z.string().datetime().nullable().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  deletedAt: z.string().datetime().nullable().optional(),
});

export const syncNoteSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  content: z.string(),
  isPinned: z.boolean().default(false),
  colorIndex: z.number().int().min(0).default(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  deletedAt: z.string().datetime().nullable().optional(),
});

export const syncRequestSchema = z.object({
  lastSyncedAt: z.string().datetime().nullable().optional(),
  tasks: z.array(syncTaskSchema).default([]),
  notes: z.array(syncNoteSchema).default([]),
});

export type SyncRequestPayload = z.infer<typeof syncRequestSchema>;

export interface SyncResponsePayload {
  serverTime: string;
  tasks: SyncTaskWire[];
  notes: SyncNoteWire[];
}

export interface SyncTaskWire {
  id: string;
  title: string;
  description: string | null;
  scheduledDate: string | null;
  startMinutes: number | null;
  endMinutes: number | null;
  repeatRule: string;
  repeatEndDate: string | null;
  repeatWeekdays: string | null;
  recurrenceGroupId: string | null;
  reminderOffsetMinutes: number | null;
  notificationId: number;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface SyncNoteWire {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  colorIndex: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

function toTaskWire(t: Task): SyncTaskWire {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    scheduledDate: t.scheduledDate,
    startMinutes: t.startMinutes,
    endMinutes: t.endMinutes,
    repeatRule: t.repeatRule,
    repeatEndDate: t.repeatEndDate,
    repeatWeekdays: t.repeatWeekdays,
    recurrenceGroupId: t.recurrenceGroupId,
    reminderOffsetMinutes: t.reminderOffsetMinutes,
    notificationId: t.notificationId,
    status: t.status,
    isCompleted: t.isCompleted,
    completedAt: t.completedAt?.toISOString() ?? null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    deletedAt: t.deletedAt?.toISOString() ?? null,
  };
}

function toNoteWire(n: Note): SyncNoteWire {
  return {
    id: n.id,
    title: n.title,
    content: n.content,
    isPinned: n.isPinned,
    colorIndex: n.colorIndex,
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
    deletedAt: n.deletedAt?.toISOString() ?? null,
  };
}

export class SyncService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async syncUserData(
    userId: string,
    payload: SyncRequestPayload,
  ): Promise<SyncResponsePayload> {
    const serverTime = this.now();

    for (const incoming of payload.tasks) {
      const existing = await this.prisma.task.findUnique({ where: { id: incoming.id } });
      if (existing && existing.userId !== userId) continue;

      const incomingUpdated = new Date(incoming.updatedAt);
      if (existing && existing.updatedAt.getTime() >= incomingUpdated.getTime()) {
        continue;
      }

      const status = deriveStatusFromLegacy(incoming.status, incoming.isCompleted);
      const data = {
        userId,
        title: incoming.title.trim(),
        description: incoming.description ?? null,
        scheduledDate: incoming.scheduledDate ?? null,
        startMinutes: incoming.startMinutes ?? null,
        endMinutes: incoming.endMinutes ?? null,
        repeatRule: incoming.repeatRule,
        repeatEndDate: incoming.repeatEndDate ?? null,
        repeatWeekdays: incoming.repeatWeekdays ?? null,
        recurrenceGroupId: incoming.recurrenceGroupId ?? null,
        reminderOffsetMinutes: incoming.reminderOffsetMinutes ?? null,
        notificationId: incoming.notificationId,
        status,
        isCompleted: status === 'completed',
        completedAt: incoming.completedAt ? new Date(incoming.completedAt) : null,
        createdAt: new Date(incoming.createdAt),
        updatedAt: incomingUpdated,
        deletedAt: incoming.deletedAt ? new Date(incoming.deletedAt) : null,
      };

      await this.prisma.task.upsert({
        where: { id: incoming.id },
        update: data,
        create: { id: incoming.id, ...data },
      });
    }

    for (const incoming of payload.notes) {
      const existing = await this.prisma.note.findUnique({ where: { id: incoming.id } });
      if (existing && existing.userId !== userId) continue;

      const incomingUpdated = new Date(incoming.updatedAt);
      if (existing && existing.updatedAt.getTime() >= incomingUpdated.getTime()) {
        continue;
      }

      const data = {
        userId,
        title: incoming.title,
        content: incoming.content,
        isPinned: incoming.isPinned,
        colorIndex: incoming.colorIndex,
        createdAt: new Date(incoming.createdAt),
        updatedAt: incomingUpdated,
        deletedAt: incoming.deletedAt ? new Date(incoming.deletedAt) : null,
      };

      await this.prisma.note.upsert({
        where: { id: incoming.id },
        update: data,
        create: { id: incoming.id, ...data },
      });
    }

    const since = payload.lastSyncedAt ? new Date(payload.lastSyncedAt) : null;
    const [tasks, notes] = await Promise.all([
      this.prisma.task.findMany({
        where: since ? { userId, updatedAt: { gt: since } } : { userId },
        orderBy: { updatedAt: 'asc' },
      }),
      this.prisma.note.findMany({
        where: since ? { userId, updatedAt: { gt: since } } : { userId },
        orderBy: { updatedAt: 'asc' },
      }),
    ]);

    return {
      serverTime: serverTime.toISOString(),
      tasks: tasks.map(toTaskWire),
      notes: notes.map(toNoteWire),
    };
  }
}
