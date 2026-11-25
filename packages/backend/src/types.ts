export type ReminderId = string;

export type Reminder = {
  id: ReminderId;
  title: string;
  /** ISO-8601 datetime when the reminder should fire */
  scheduledAt: string;
  /** Optional local file path or URI for a voice recording */
  voiceUri?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateReminderInput = {
  title: string;
  scheduledAt: string;
  voiceUri?: string;
};

export type UpdateReminderInput = Partial<
  Pick<Reminder, 'title' | 'scheduledAt' | 'voiceUri' | 'completed'>
>;