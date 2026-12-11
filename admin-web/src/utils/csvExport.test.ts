import { describe, expect, it } from 'vitest';
import type { AdminTaskRow } from '../api/types';
import { buildTasksCsv, formatMinutes } from './csvExport';

describe('csvExport', () => {
  it('formats minutes of day to HH:mm', () => {
    expect(formatMinutes(540)).toBe('09:00');
    expect(formatMinutes(1005)).toBe('16:45');
    expect(formatMinutes(null)).toBe('');
  });

  it('escapes commas and quotes in CSV rows', () => {
    const rows: AdminTaskRow[] = [
      {
        id: 't1',
        title: 'Call "Client", urgent',
        description: null,
        userEmail: 'dev@gmail.com',
        status: 'open',
        effectiveStatus: 'overdue',
        scheduledDate: '2026-12-10',
        startMinutes: 540,
        endMinutes: 600,
        completedAt: null,
        createdAt: '2026-12-09T01:00:00.000Z',
        updatedAt: '2026-12-09T02:00:00.000Z',
      },
    ];
    const csv = buildTasksCsv(rows);
    expect(csv).toContain('"Call ""Client"", urgent"');
    expect(csv).toContain('09:00-10:00');
    expect(csv).toContain('overdue');
  });
});
