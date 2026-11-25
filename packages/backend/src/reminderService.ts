import type {
  CreateReminderInput,
  Reminder,
  ReminderId,
  UpdateReminderInput,
} from './types';
import type { ReminderStorage } from './storage/types';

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
    if (!input.title.trim()) {
      return Promise.reject(new Error('Title is required'));
    }
    const scheduled = Date.parse(input.scheduledAt);
    if (Number.isNaN(scheduled)) {
      return Promise.reject(new Error('scheduledAt must be a valid ISO datetime'));
    }
    return this.storage.createReminder(input);
  }

  updateReminder(id: ReminderId, patch: UpdateReminderInput): Promise<Reminder> {
    if (patch.title !== undefined && !patch.title.trim()) {
      return Promise.reject(new Error('Title cannot be empty'));
    }
    if (patch.scheduledAt !== undefined && Number.isNaN(Date.parse(patch.scheduledAt))) {
      return Promise.reject(new Error('scheduledAt must be a valid ISO datetime'));
    }
    return this.storage.updateReminder(id, patch);
  }

  deleteReminder(id: ReminderId): Promise<void> {
    return this.storage.deleteReminder(id);
  }

  async markComplete(id: ReminderId): Promise<Reminder> {
    return this.updateReminder(id, { completed: true });
  }
}