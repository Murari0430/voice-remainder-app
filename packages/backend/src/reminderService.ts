import type {
  CreateReminderInput,
  Reminder,
  ReminderId,
  UpdateReminderInput,
} from './types';
import type { ReminderStorage } from './storage/types';

function normalizeWeekdays(days: number[]): number[] {
  return [...new Set(days)].sort((a, b) => a - b);
}

function assertWeekdays(scheduleType: string, weekdays: number[] | undefined) {
  if (scheduleType === 'weekdays') {
    if (!weekdays?.length) {
      throw new Error('At least one weekday is required');
    }
    const valid = weekdays.every(d => d >= 0 && d <= 6 && Number.isInteger(d));
    if (!valid) {
      throw new Error('weekdays must be integers 0–6');
    }
  }
}

export class ReminderService {
  constructor(private readonly storage: ReminderStorage) {}

  async init(): Promise<void> {
    await this.storage.init();
  }

  listReminders(): Promise<Reminder[]> {
    return this.storage.listReminders();
  }

  getReminder(id: ReminderId): Promise<Reminder | null> {
    return this.storage.getReminder(id);
  }

  createReminder(input: CreateReminderInput): Promise<Reminder> {
    if (!input.name.trim()) {
      return Promise.reject(new Error('Name is required'));
    }
    if (!input.title.trim()) {
      return Promise.reject(new Error('Reminder message is required'));
    }
    if (Number.isNaN(Date.parse(input.scheduledAt))) {
      return Promise.reject(new Error('scheduledAt must be a valid ISO datetime'));
    }
    try {
      assertWeekdays(input.scheduleType, input.weekdays);
    } catch (e) {
      return Promise.reject(e);
    }
    return this.storage.createReminder({
      ...input,
      name: input.name.trim(),
      title: input.title.trim(),
      weekdays:
        input.scheduleType === 'weekdays'
          ? normalizeWeekdays(input.weekdays)
          : [],
    });
  }

  updateReminder(id: ReminderId, patch: UpdateReminderInput): Promise<Reminder> {
    if (patch.name !== undefined && !patch.name.trim()) {
      return Promise.reject(new Error('Name cannot be empty'));
    }
    if (patch.title !== undefined && !patch.title.trim()) {
      return Promise.reject(new Error('Reminder message cannot be empty'));
    }
    if (
      patch.scheduledAt !== undefined &&
      Number.isNaN(Date.parse(patch.scheduledAt))
    ) {
      return Promise.reject(new Error('scheduledAt must be a valid ISO datetime'));
    }
    if (patch.scheduleType === 'weekdays') {
      try {
        assertWeekdays('weekdays', patch.weekdays ?? []);
      } catch (e) {
        return Promise.reject(e);
      }
    }
    const normalized: UpdateReminderInput = { ...patch };
    if (patch.name !== undefined) {
      normalized.name = patch.name.trim();
    }
    if (patch.title !== undefined) {
      normalized.title = patch.title.trim();
    }
    if (patch.weekdays !== undefined) {
      normalized.weekdays = normalizeWeekdays(patch.weekdays);
    }
    return this.storage.updateReminder(id, normalized);
  }

  deleteReminder(id: ReminderId): Promise<void> {
    return this.storage.deleteReminder(id);
  }

  async markComplete(id: ReminderId): Promise<Reminder> {
    return this.updateReminder(id, { completed: true });
  }
}