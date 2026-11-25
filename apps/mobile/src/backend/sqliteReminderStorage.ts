import { open } from '@op-engineering/op-sqlite';
import type {
  CreateReminderInput,
  Reminder,
  ReminderId,
  ReminderStorage,
  UpdateReminderInput,
} from '@voice-reminder/backend';

const DB_NAME = 'voice_reminder.db';

type ReminderRow = {
  id: string;
  title: string;
  scheduled_at: string;
  voice_uri: string | null;
  completed: number;
  created_at: string;
  updated_at: string;
};

function rowToReminder(row: ReminderRow): Reminder {
  return {
    id: row.id,
    title: row.title,
    scheduledAt: row.scheduled_at,
    voiceUri: row.voice_uri ?? undefined,
    completed: row.completed === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function createSqliteReminderStorage(): ReminderStorage {
  const db = open({ name: DB_NAME });

  return {
    async init() {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS reminders (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          scheduled_at TEXT NOT NULL,
          voice_uri TEXT,
          completed INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
    },

    async listReminders() {
      const result = await db.execute(
        'SELECT * FROM reminders ORDER BY scheduled_at ASC;',
      );
      const rows = (result.rows ?? []) as ReminderRow[];
      return rows.map(rowToReminder);
    },

    async getReminder(id: ReminderId) {
      const result = await db.execute('SELECT * FROM reminders WHERE id = ?;', [
        id,
      ]);
      const row = (result.rows?.[0] ?? null) as ReminderRow | null;
      return row ? rowToReminder(row) : null;
    },

    async createReminder(input: CreateReminderInput) {
      const now = new Date().toISOString();
      const reminder: Reminder = {
        id: newId(),
        title: input.title.trim(),
        scheduledAt: input.scheduledAt,
        voiceUri: input.voiceUri,
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      await db.execute(
        `INSERT INTO reminders (id, title, scheduled_at, voice_uri, completed, created_at, updated_at)
         VALUES (?, ?, ?, ?, 0, ?, ?);`,
        [
          reminder.id,
          reminder.title,
          reminder.scheduledAt,
          reminder.voiceUri ?? null,
          reminder.createdAt,
          reminder.updatedAt,
        ],
      );
      return reminder;
    },

    async updateReminder(id: ReminderId, patch: UpdateReminderInput) {
      const existing = await this.getReminder(id);
      if (!existing) {
        throw new Error(`Reminder not found: ${id}`);
      }
      const updated: Reminder = {
        ...existing,
        ...patch,
        title: patch.title?.trim() ?? existing.title,
        updatedAt: new Date().toISOString(),
      };
      await db.execute(
        `UPDATE reminders SET title = ?, scheduled_at = ?, voice_uri = ?, completed = ?, updated_at = ?
         WHERE id = ?;`,
        [
          updated.title,
          updated.scheduledAt,
          updated.voiceUri ?? null,
          updated.completed ? 1 : 0,
          updated.updatedAt,
          id,
        ],
      );
      return updated;
    },

    async deleteReminder(id: ReminderId) {
      const existing = await this.getReminder(id);
      if (!existing) {
        throw new Error(`Reminder not found: ${id}`);
      }
      await db.execute('DELETE FROM reminders WHERE id = ?;', [id]);
    },
  };
}