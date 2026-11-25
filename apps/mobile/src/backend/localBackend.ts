import { ReminderService } from '@voice-reminder/backend';
import { createSqliteReminderStorage } from './sqliteReminderStorage';

let service: ReminderService | null = null;
let initPromise: Promise<ReminderService> | null = null;

export async function getLocalBackend(): Promise<ReminderService> {
  if (service) {
    return service;
  }
  if (!initPromise) {
    initPromise = (async () => {
      const next = new ReminderService(createSqliteReminderStorage());
      await next.init();
      service = next;
      return next;
    })();
  }
  return initPromise;
}