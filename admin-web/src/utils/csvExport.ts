import type { AdminTaskRow } from '../api/types';

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function formatMinutes(minutes: number | null): string {
  if (minutes === null) return '';
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function buildTasksCsv(rows: readonly AdminTaskRow[]): string {
  const header = [
    'ID',
    'Title',
    'User Email',
    'Effective Status',
    'Stored Status',
    'Scheduled Date',
    'Time',
    'Completed At',
    'Updated At',
  ];

  const lines = rows.map((row) => {
    const timeRange =
      row.startMinutes !== null
        ? `${formatMinutes(row.startMinutes)}${row.endMinutes !== null ? `-${formatMinutes(row.endMinutes)}` : ''}`
        : '';
    return [
      row.id,
      row.title,
      row.userEmail,
      row.effectiveStatus,
      row.status,
      row.scheduledDate ?? '',
      timeRange,
      row.completedAt ?? '',
      row.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header.join(','), ...lines].join('\r\n');
}

export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
