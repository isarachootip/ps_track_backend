import type { AdminTaskQuery, AdminUser, TaskStatusFilter } from '../api/types';

interface Props {
  query: AdminTaskQuery;
  users: readonly AdminUser[];
  onChange: (patch: Partial<AdminTaskQuery>) => void;
  onRefresh: () => void;
  onExportCsv: () => void;
}

export function TaskFiltersBar({
  query,
  users,
  onChange,
  onRefresh,
  onExportCsv,
}: Props) {
  return (
    <div className="card filters-bar">
      <div className="field" style={{ marginTop: 0, minWidth: 160 }}>
        <label htmlFor="status-filter">สถานะ</label>
        <select
          id="status-filter"
          value={query.status}
          onChange={(e) =>
            onChange({ status: e.target.value as TaskStatusFilter, page: 1 })
          }
        >
          <option value="all">ทั้งหมด (All)</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="overdue">Overdue</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="field" style={{ marginTop: 0, minWidth: 220 }}>
        <label htmlFor="user-filter">ผู้ใช้งาน (Gmail)</label>
        <select
          id="user-filter"
          value={query.userEmail}
          onChange={(e) => onChange({ userEmail: e.target.value, page: 1 })}
        >
          <option value="">ทุกคน ({users.length} คน)</option>
          {users.map((u) => (
            <option key={u.id} value={u.email}>
              {u.email} ({u.taskCount})
            </option>
          ))}
        </select>
      </div>

      <div className="field" style={{ marginTop: 0, flex: 1, minWidth: 200 }}>
        <label htmlFor="search-filter">ค้นหา</label>
        <input
          id="search-filter"
          type="search"
          placeholder="ชื่องาน, รายละเอียด หรืออีเมล..."
          value={query.search}
          onChange={(e) => onChange({ search: e.target.value, page: 1 })}
        />
      </div>

      <div className="field" style={{ marginTop: 0 }}>
        <label htmlFor="from-date">ตั้งแต่วันที่</label>
        <input
          id="from-date"
          type="date"
          value={query.fromDate}
          onChange={(e) => onChange({ fromDate: e.target.value, page: 1 })}
        />
      </div>

      <div className="field" style={{ marginTop: 0 }}>
        <label htmlFor="to-date">ถึงวันที่</label>
        <input
          id="to-date"
          type="date"
          value={query.toDate}
          onChange={(e) => onChange({ toDate: e.target.value, page: 1 })}
        />
      </div>

      <button type="button" className="btn btn-outline" onClick={onRefresh}>
        รีเฟรช
      </button>
      <button type="button" className="btn btn-primary" onClick={onExportCsv}>
        Export CSV
      </button>
    </div>
  );
}
