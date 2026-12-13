import type { CreateReminderInput, Reminder, ReminderId, UpdateReminderInput } from '../types';
import type { ReminderStorage } from './types';

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function createInMemoryReminderStorage(): ReminderStorage {
  const reminders = new Map<ReminderId, Reminder>();

  return {
    async init() {
      /* no-op */
    },

    async listReminders() {
      return [...reminders.values()].sort((a, b) =>
        a.scheduledAt.localeCompare(b.scheduledAt),
      );
    },

    async getReminder(id) {
      return reminders.get(id) ?? null;
    },

    async createReminder(input: CreateReminderInput) {
      const now = new Date().toISOString();
      const reminder: Reminder = {
        id: newId(),
        name: input.name.trim(),
        title: input.title.trim(),
        scheduleType: input.scheduleType,
        weekdays: input.weekdays,
        scheduledAt: input.scheduledAt,
        voiceUri: input.voiceUri,
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      reminders.set(reminder.id, reminder);
      return reminder;
    },

    async updateReminder(id: ReminderId, patch: UpdateReminderInput) {
      const existing = reminders.get(id);
      if (!existing) {
        throw new Error(`Reminder not found: ${id}`);
      }
      const updated: Reminder = {
        ...existing,
        ...patch,
        name: patch.name?.trim() ?? existing.name,
        title: patch.title?.trim() ?? existing.title,
        weekdays: patch.weekdays ?? existing.weekdays,
        updatedAt: new Date().toISOString(),
      };
      reminders.set(id, updated);
      return updated;
    },

    async deleteReminder(id) {
      if (!reminders.delete(id)) {
        throw new Error(`Reminder not found: ${id}`);
      }
    },
  };
}