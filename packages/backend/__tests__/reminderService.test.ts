import {
  ReminderService,
  createInMemoryReminderStorage,
} from '../src';

describe('ReminderService', () => {
  it('creates and lists reminders sorted by scheduledAt', async () => {
    const service = new ReminderService(createInMemoryReminderStorage());
    await service.init();

    await service.createReminder({
      name: 'Later',
      title: 'Later message',
      scheduleType: 'date',
      weekdays: [],
      scheduledAt: '2026-12-01T10:00:00.000Z',
    });
    await service.createReminder({
      name: 'Sooner',
      title: 'Sooner message',
      scheduleType: 'date',
      weekdays: [],
      scheduledAt: '2026-11-01T10:00:00.000Z',
    });

    const list = await service.listReminders();
    expect(list).toHaveLength(2);
    expect(list[0].name).toBe('Sooner');
  });

  it('rejects empty title', async () => {
    const service = new ReminderService(createInMemoryReminderStorage());
    await service.init();
    await expect(
      service.createReminder({
        name: 'Test',
        title: '   ',
        scheduleType: 'date',
        weekdays: [],
        scheduledAt: '2026-11-01T10:00:00.000Z',
      }),
    ).rejects.toThrow('Reminder message is required');
  });
});