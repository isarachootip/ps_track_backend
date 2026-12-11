import { useCallback, useEffect, useState } from 'react';
import { adminApi, ApiClientError } from '../api/client';
import type {
  AdminSummary,
  AdminTaskQuery,
  AdminTaskRow,
  AdminUser,
  AuthUser,
} from '../api/types';
import { StatusSummaryCards } from '../components/StatusSummaryCards';
import { TaskFiltersBar } from '../components/TaskFiltersBar';
import { TaskStatusTable } from '../components/TaskStatusTable';
import { buildTasksCsv, downloadCsv } from '../utils/csvExport';

interface Props {
  user: AuthUser;
  onLogout: () => void;
}

const INITIAL_SUMMARY: AdminSummary = {
  total: 0,
  open: 0,
  inProgress: 0,
  overdue: 0,
  completed: 0,
  cancelled: 0,
  userCount: 0,
};

export function DashboardPage({ user, onLogout }: Props) {
  const [summary, setSummary] = useState<AdminSummary>(INITIAL_SUMMARY);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [rows, setRows] = useState<AdminTaskRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<AdminTaskQuery>({
    status: 'all',
    userEmail: '',
    search: '',
    fromDate: '',
    toDate: '',
    page: 1,
    pageSize: 50,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryRes, usersRes, tasksRes] = await Promise.all([
        adminApi.getSummary(),
        adminApi.getUsers(),
        adminApi.getTasks(query),
      ]);
      setSummary(summaryRes);
      setUsers(usersRes.users);
      setRows(tasksRes.items);
      setTotal(tasksRes.total);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่',
      );
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function handleExportCsv() {
    const csv = buildTasksCsv(rows);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`ps_track_tasks_${stamp}.csv`, csv);
  }

  return (
    <div>
      <header className="topbar">
        <div>
          <strong style={{ fontSize: 18 }}>Put &amp; Track — All Task Status</strong>
          <div className="muted" style={{ fontSize: 12 }}>
            ผู้ใช้งานทั้งหมด {summary.userCount} บัญชี
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="muted">{user.email}</span>
          <button type="button" className="btn btn-outline" onClick={onLogout}>
            ออกจากระบบ
          </button>
        </div>
      </header>

      <main className="container">
        <StatusSummaryCards
          summary={summary}
          selectedStatus={query.status}
          onSelectStatus={(status) => setQuery((q) => ({ ...q, status, page: 1 }))}
        />

        <TaskFiltersBar
          query={query}
          users={users}
          onChange={(patch) => setQuery((q) => ({ ...q, ...patch }))}
          onRefresh={() => void loadData()}
          onExportCsv={handleExportCsv}
        />

        {error && <div className="error-banner">{error}</div>}

        <TaskStatusTable
          rows={rows}
          total={total}
          page={query.page}
          pageSize={query.pageSize}
          loading={loading}
          onPageChange={(page) => setQuery((q) => ({ ...q, page }))}
        />
      </main>
    </div>
  );
}
