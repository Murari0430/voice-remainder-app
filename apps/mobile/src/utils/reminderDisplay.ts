import type { Reminder } from '@voice-reminder/backend';

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Title line on the home list tile (not the reminder message). */
export function formatReminderTileName(reminder: Reminder): string {
  const name = reminder.name.trim();
  if (name) {
    return name;
  }
  // Reminders created before `name` existed only stored the message in title.
  return reminder.title;
}

function weekdayShortLabel(dayIndex: number): string {
  const base = new Date(2024, 0, 1 + ((dayIndex + 6) % 7));
  return base.toLocaleDateString(undefined, { weekday: 'short' });
}

const ALL_WEEKDAYS = new Set([0, 1, 2, 3, 4, 5, 6]);
function uniqueWeekdays(weekdays: number[]): number[] {
  return [...new Set(weekdays)].filter(
    d => d >= 0 && d <= 6 && Number.isInteger(d),
  );
}

function isEveryDay(weekdays: number[]): boolean {
  if (weekdays.length !== 7) {
    return false;
  }
  return weekdays.every(d => ALL_WEEKDAYS.has(d));
}

function isWeekendsOnly(weekdays: number[]): boolean {
  if (weekdays.length !== 2) {
    return false;
  }
  const set = new Set(weekdays);
  return set.has(0) && set.has(6);
}

export function formatWeekdaysList(weekdays: number[]): string {
  const unique = uniqueWeekdays(weekdays);
  if (unique.length === 0) {
    return '';
  }
  if (isEveryDay(unique)) {
    return 'Everyday';
  }
  if (isWeekendsOnly(unique)) {
    return 'Weekends';
  }
  const sorted = [...unique].sort(
    (a, b) => WEEKDAY_ORDER.indexOf(a) - WEEKDAY_ORDER.indexOf(b),
  );
  return sorted.map(weekdayShortLabel).join(', ');
}

export function formatReminderSchedule(reminder: Reminder): string {
  const time = new Date(reminder.scheduledAt);
  const timeLabel = Number.isNaN(time.getTime())
    ? reminder.scheduledAt
    : time.toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      });

  if (reminder.scheduleType === 'weekdays' && reminder.weekdays.length > 0) {
    return `${formatWeekdaysList(reminder.weekdays)} · ${timeLabel}`;
  }

  const dateLabel = Number.isNaN(time.getTime())
    ? ''
    : time.toLocaleDateString(undefined, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
  return dateLabel ? `${dateLabel} · ${timeLabel}` : timeLabel;
}