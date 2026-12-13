import { open } from '@op-engineering/op-sqlite';
import type {
  CreateReminderInput,
  Reminder,
  ReminderId,
  ReminderStorage,
  ScheduleType,
  UpdateReminderInput,
} from '@voice-reminder/backend';

const DB_NAME = 'voice_reminder.db';

type ReminderRow = {
  id: string;
  name: string | null;
  title: string;
  schedule_type: string;
  weekdays: string | null;
  scheduled_at: string;
  voice_uri: string | null;
  completed: number;
  created_at: string;
  updated_at: string;
};

function parseWeekdays(raw: string | null): number[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((n): n is number => typeof n === 'number');
  } catch {
    return [];
  }
}

function rowToReminder(row: ReminderRow): Reminder {
  return {
    id: row.id,
    name: (row.name ?? '').trim(),
    title: row.title,
    scheduleType: (row.schedule_type as ScheduleType) || 'date',
    weekdays: parseWeekdays(row.weekdays),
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

async function ensureSchema(db: ReturnType<typeof open>) {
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

  const info = await db.execute('PRAGMA table_info(reminders);');
  const columns = new Set(
    ((info.rows ?? []) as { name: string }[]).map(r => r.name),
  );
  if (!columns.has('schedule_type')) {
    await db.execute(
      `ALTER TABLE reminders ADD COLUMN schedule_type TEXT NOT NULL DEFAULT 'date';`,
    );
  }
  if (!columns.has('weekdays')) {
    await db.execute(`ALTER TABLE reminders ADD COLUMN weekdays TEXT;`);
  }
  if (!columns.has('name')) {
    await db.execute(
      `ALTER TABLE reminders ADD COLUMN name TEXT NOT NULL DEFAULT '';`,
    );
  }
}

export function createSqliteReminderStorage(): ReminderStorage {
  const db = open({ name: DB_NAME });

  return {
    async init() {
      await ensureSchema(db);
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
      await db.execute(
        `INSERT INTO reminders (id, name, title, schedule_type, weekdays, scheduled_at, voice_uri, completed, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
        [
          reminder.id,
          reminder.name,
          reminder.title,
          reminder.scheduleType,
          JSON.stringify(reminder.weekdays),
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
        name: patch.name?.trim() ?? existing.name,
        title: patch.title?.trim() ?? existing.title,
        weekdays: patch.weekdays ?? existing.weekdays,
        updatedAt: new Date().toISOString(),
      };
      await db.execute(
        `UPDATE reminders SET name = ?, title = ?, schedule_type = ?, weekdays = ?, scheduled_at = ?, voice_uri = ?, completed = ?, updated_at = ?
         WHERE id = ?;`,
        [
          updated.name,
          updated.title,
          updated.scheduleType,
          JSON.stringify(updated.weekdays),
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