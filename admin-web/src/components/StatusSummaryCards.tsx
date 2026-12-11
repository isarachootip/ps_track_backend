import type { AdminSummary, TaskStatusFilter } from '../api/types';

interface Props {
  summary: AdminSummary;
  selectedStatus: TaskStatusFilter;
  onSelectStatus: (status: TaskStatusFilter) => void;
}

interface CardDef {
  key: TaskStatusFilter;
  label: string;
  value: number;
  color: string;
}

export function StatusSummaryCards({
  summary,
  selectedStatus,
  onSelectStatus,
}: Props) {
  const cards: CardDef[] = [
    { key: 'all', label: 'All Tasks', value: summary.total, color: '#0f172a' },
    { key: 'open', label: 'Open', value: summary.open, color: '#1d4ed8' },
    { key: 'in_progress', label: 'In Progress', value: summary.inProgress, color: '#b45309' },
    { key: 'overdue', label: 'Overdue', value: summary.overdue, color: '#b91c1c' },
    { key: 'completed', label: 'Completed', value: summary.completed, color: '#15803d' },
    { key: 'cancelled', label: 'Cancelled', value: summary.cancelled, color: '#475569' },
  ];

  return (
    <div className="kpi-grid">
      {cards.map((card) => (
        <div
          key={card.key}
          role="button"
          tabIndex={0}
          className={`card kpi-card ${selectedStatus === card.key ? 'active' : ''}`}
          onClick={() => onSelectStatus(card.key)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onSelectStatus(card.key);
          }}
        >
          <div className="kpi-label">{card.label}</div>
          <div className="kpi-value" style={{ color: card.color }}>
            {card.value}
          </div>
        </div>
      ))}
    </div>
  );
}
