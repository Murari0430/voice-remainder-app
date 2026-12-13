export type ReminderId = string;

export type ScheduleType = 'weekdays' | 'date';

export type Reminder = {
  id: ReminderId;
  /** Short label shown on the home list tile */
  name: string;
  /** Reminder message / content */
  title: string;
  scheduleType: ScheduleType;
  /** 0 = Sun … 6 = Sat; used when scheduleType is `weekdays` */
  weekdays: number[];
  /**
   * `date`: full fire datetime (ISO).
   * `weekdays`: time-of-day only, encoded as ISO (date part is arbitrary).
   */
  scheduledAt: string;
  voiceUri?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateReminderInput = {
  name: string;
  title: string;
  scheduleType: ScheduleType;
  weekdays: number[];
  scheduledAt: string;
  voiceUri?: string;
};

export type UpdateReminderInput = Partial<
  Pick<
    Reminder,
    | 'name'
    | 'title'
    | 'scheduleType'
    | 'weekdays'
    | 'scheduledAt'
    | 'voiceUri'
    | 'completed'
  >
>;