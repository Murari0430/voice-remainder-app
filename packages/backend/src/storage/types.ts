import type {
  CreateReminderInput,
  Reminder,
  ReminderId,
  UpdateReminderInput,
} from '../types';

/**
 * Pluggable persistence — on mobile this is SQLite (device-local);
 * in tests it can be an in-memory implementation.
 */
export interface ReminderStorage {
  init(): Promise<void>;
  listReminders(): Promise<Reminder[]>;
  getReminder(id: ReminderId): Promise<Reminder | null>;
  createReminder(input: CreateReminderInput): Promise<Reminder>;
  updateReminder(id: ReminderId, patch: UpdateReminderInput): Promise<Reminder>;
  deleteReminder(id: ReminderId): Promise<void>;
}