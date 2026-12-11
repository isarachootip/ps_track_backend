export type StoredTaskStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type EffectiveTaskStatus = StoredTaskStatus | 'overdue';

export interface TaskScheduleLike {
  status: StoredTaskStatus;
  scheduledDate: string | null;
  startMinutes: number | null;
}

export function isClosedStatus(status: StoredTaskStatus): boolean {
  return status === 'completed' || status === 'cancelled';
}

export function isTaskOverdue(task: TaskScheduleLike, now: Date): boolean {
  if (isClosedStatus(task.status) || !task.scheduledDate) {
    return false;
  }
  const parts = task.scheduledDate.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (!year || !month || !day) return false;

  if (task.startMinutes !== null) {
    const hour = Math.floor(task.startMinutes / 60);
    const minute = task.startMinutes % 60;
    const scheduled = new Date(year, month - 1, day, hour, minute);
    return scheduled.getTime() < now.getTime();
  }

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueDay = new Date(year, month - 1, day);
  return dueDay.getTime() < todayStart.getTime();
}

export function computeEffectiveTaskStatus(
  task: TaskScheduleLike,
  now: Date,
): EffectiveTaskStatus {
  if (isTaskOverdue(task, now)) return 'overdue';
  return task.status;
}

export function deriveStatusFromLegacy(
  status: StoredTaskStatus | undefined,
  isCompleted: boolean,
): StoredTaskStatus {
  if (status) return status;
  return isCompleted ? 'completed' : 'open';
}
