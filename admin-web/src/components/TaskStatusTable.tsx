import type { AdminTaskRow, EffectiveTaskStatus } from '../api/types';
import { formatMinutes } from '../utils/csvExport';

interface Props {
  rows: readonly AdminTaskRow[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  onPageChange: (page: number) => void;
}

const STATUS_LABELS: Record<EffectiveTaskStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  overdue: 'Overdue',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('th-TH', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function TaskStatusTable({
  rows,
  total,
  page,
  pageSize,
  loading,
  onPageChange,
}: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="card">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>งาน</th>
              <th>ผู้ใช้งาน</th>
              <th>สถานะ</th>
              <th>วัน/เวลาที่กำหนด</th>
              <th>ปิดงานเมื่อ</th>
              <th>อัปเดตล่าสุด</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 32 }}>
                  กำลังโหลดข้อมูล...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 32 }}>
                  ไม่พบรายการงานตามเงื่อนไขที่เลือก
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{row.title}</div>
                    {row.description && (
                      <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                        {row.description}
                      </div>
                    )}
                  </td>
                  <td>{row.userEmail}</td>
                  <td>
                    <span className={`badge badge-${row.effectiveStatus}`}>
                      {STATUS_LABELS[row.effectiveStatus]}
                    </span>
                  </td>
                  <td>
                    {row.scheduledDate ?? '—'}
                    {row.startMinutes !== null && (
                      <div className="muted" style={{ fontSize: 12 }}>
                        {formatMinutes(row.startMinutes)}
                        {row.endMinutes !== null
                          ? ` - ${formatMinutes(row.endMinutes)}`
                          : ''}
                      </div>
                    )}
                  </td>
                  <td>{formatDateTime(row.completedAt)}</td>
                  <td>{formatDateTime(row.updatedAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px',
        }}
      >
        <span className="muted">
          ทั้งหมด {total} รายการ (หน้า {page} / {totalPages})
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-outline"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            ก่อนหน้า
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            ถัดไป
          </button>
        </div>
      </div>
    </div>
  );
}
