import { describe, expect, it } from 'vitest';
import {
  computeEffectiveTaskStatus,
  deriveStatusFromLegacy,
  isClosedStatus,
  isTaskOverdue,
} from '../src/domain/task-status.js';

describe('task-status', () => {
  const now = new Date(2026, 11, 11, 10, 0); // 2026-12-11 10:00

  it('identifies closed statuses accurately', () => {
    expect(isClosedStatus('open')).toBe(false);
    expect(isClosedStatus('in_progress')).toBe(false);
    expect(isClosedStatus('completed')).toBe(true);
    expect(isClosedStatus('cancelled')).toBe(true);
  });

  it('marks unclosed past-due tasks as overdue', () => {
    expect(
      computeEffectiveTaskStatus(
        { status: 'open', scheduledDate: '2026-12-10', startMinutes: null },
        now,
      ),
    ).toBe('overdue');

    expect(
      computeEffectiveTaskStatus(
        { status: 'in_progress', scheduledDate: '2026-12-11', startMinutes: 540 }, // 09:00
        now,
      ),
    ).toBe('overdue');
  });

  it('never marks completed or cancelled tasks as overdue', () => {
    expect(
      isTaskOverdue(
        { status: 'completed', scheduledDate: '2026-12-01', startMinutes: 540 },
        now,
      ),
    ).toBe(false);
    expect(
      computeEffectiveTaskStatus(
        { status: 'cancelled', scheduledDate: '2026-12-01', startMinutes: null },
        now,
      ),
    ).toBe('cancelled');
  });

  it('keeps future unclosed tasks in their stored status', () => {
    expect(
      computeEffectiveTaskStatus(
        { status: 'in_progress', scheduledDate: '2026-12-11', startMinutes: 660 }, // 11:00
        now,
      ),
    ).toBe('in_progress');
  });

  it('derives status from legacy isCompleted flag when status omitted', () => {
    expect(deriveStatusFromLegacy(undefined, true)).toBe('completed');
    expect(deriveStatusFromLegacy(undefined, false)).toBe('open');
    expect(deriveStatusFromLegacy('cancelled', false)).toBe('cancelled');
  });
});
