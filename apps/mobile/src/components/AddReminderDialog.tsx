import DateTimePicker, {
  type DateTimePickerChangeEvent,
} from '@react-native-community/datetimepicker';
import type { Reminder, ScheduleType } from '@voice-reminder/backend';
import React, { useEffect, useState } from 'react';
import { calm } from '../theme/calmColors';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export type ReminderFormValues = {
  id?: string;
  name: string;
  title: string;
  scheduleType: ScheduleType;
  weekdays: number[];
  scheduledAt: string;
};

type Props = {
  visible: boolean;
  saving?: boolean;
  editingReminder?: Reminder | null;
  onClose: () => void;
  onSave: (values: ReminderFormValues) => void | Promise<void>;
  onDelete?: (id: string) => void | Promise<void>;
};

type PickerMode = 'date' | 'time' | null;
type DateTab = 'weekday' | 'calendar';

type WeekdayOption = {
  dayIndex: number;
  label: string;
};

function defaultDate(): Date {
  const d = new Date();
  d.setSeconds(0, 0);
  return d;
}

function defaultTime(): Date {
  const t = new Date();
  t.setSeconds(0, 0);
  t.setMinutes(t.getMinutes() + 30);
  return t;
}

function combineDateAndTime(datePart: Date, timePart: Date): Date {
  const combined = new Date(datePart);
  combined.setHours(
    timePart.getHours(),
    timePart.getMinutes(),
    timePart.getSeconds(),
    0,
  );
  return combined;
}

/** Monday-first weekday labels for the horizontal row. */
function buildWeekdayOptions(): WeekdayOption[] {
  const monday = new Date(2024, 0, 1);
  const order: WeekdayOption[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    order.push({
      dayIndex: d.getDay(),
      label: d.toLocaleDateString(undefined, { weekday: 'short' }),
    });
  }
  return order;
}

const WEEKDAY_OPTIONS = buildWeekdayOptions();
const TIME_ANCHOR = new Date(2000, 0, 1);

function encodeTimeOnly(time: Date): string {
  return combineDateAndTime(TIME_ANCHOR, time).toISOString();
}

function formatDateLabel(d: Date): string {
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTimeLabel(d: Date): string {
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function AddReminderDialog({
  visible,
  saving = false,
  editingReminder = null,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(defaultTime);
  const [dateTab, setDateTab] = useState<DateTab>('weekday');
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([]);
  const [pickerMode, setPickerMode] = useState<PickerMode>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const isEditing = editingReminder != null;

  useEffect(() => {
    if (!visible) {
      return;
    }
    if (editingReminder) {
      setName(editingReminder.name);
      setTitle(editingReminder.title);
      if (editingReminder.scheduleType === 'weekdays') {
        setDateTab('weekday');
        setSelectedWeekdays(editingReminder.weekdays);
        setTime(new Date(editingReminder.scheduledAt));
        setDate(defaultDate());
      } else {
        setDateTab('calendar');
        const when = new Date(editingReminder.scheduledAt);
        setDate(when);
        setTime(when);
        setSelectedWeekdays([]);
      }
    } else {
      const today = new Date();
      setName('');
      setTitle('');
      setTime(defaultTime());
      setDateTab('weekday');
      setSelectedWeekdays([today.getDay()]);
      setDate(defaultDate());
    }
    setPickerMode(null);
    setFormError(null);
  }, [visible, editingReminder]);

  const toggleWeekday = (weekday: number) => {
    setSelectedWeekdays(current => {
      if (current.includes(weekday)) {
        return current.filter(d => d !== weekday);
      }
      return [...current, weekday];
    });
    setFormError(null);
  };

  const switchDateTab = (tab: DateTab) => {
    setDateTab(tab);
    setPickerMode(null);
  };

  /** New API: fires only when user confirms a date/time (not on dismiss). */
  const onDateTimeValueChange = (
    _event: DateTimePickerChangeEvent,
    selected: Date,
  ) => {
    if (pickerMode === 'date') {
      setDate(selected);
    } else if (pickerMode === 'time') {
      setTime(selected);
    }
    if (Platform.OS === 'android') {
      setPickerMode(null);
    }
  };

  const onPickerDismiss = () => {
    setPickerMode(null);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedMessage = title.trim();
    if (!trimmedName) {
      setFormError('Please enter a reminder name.');
      return;
    }
    if (!trimmedMessage) {
      setFormError('Please enter a reminder message.');
      return;
    }

    if (dateTab === 'weekday') {
      if (selectedWeekdays.length === 0) {
        setFormError('Select at least one weekday.');
        return;
      }
      setFormError(null);
      await onSave({
        id: editingReminder?.id,
        name: trimmedName,
        title: trimmedMessage,
        scheduleType: 'weekdays',
        weekdays: [...selectedWeekdays].sort((a, b) => a - b),
        scheduledAt: encodeTimeOnly(time),
      });
      return;
    }

    const scheduled = combineDateAndTime(new Date(date), time);
    if (scheduled.getTime() <= Date.now()) {
      setFormError('Pick a date and time in the future.');
      return;
    }

    setFormError(null);
    await onSave({
      id: editingReminder?.id,
      name: trimmedName,
      title: trimmedMessage,
      scheduleType: 'date',
      weekdays: [],
      scheduledAt: scheduled.toISOString(),
    });
  };

  const handleDelete = async () => {
    if (!editingReminder || !onDelete) {
      return;
    }
    setFormError(null);
    await onDelete(editingReminder.id);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboard}>
          <Pressable style={styles.card} onPress={e => e.stopPropagation()}>
            <View style={styles.headerBand}>
              <Text style={styles.heading}>
                {isEditing ? 'Edit reminder' : 'Add reminder'}
              </Text>
            </View>

            <View style={styles.dialogBody}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Morning meds"
              placeholderTextColor="#9ca3af"
              value={name}
              onChangeText={setName}
              editable={!saving}
              autoFocus
            />

            <Text style={styles.label}>Reminder message</Text>
            <TextInput
              style={[styles.input, styles.messageInput]}
              placeholder="What do you want to remember?"
              placeholderTextColor="#9ca3af"
              value={title}
              onChangeText={setTitle}
              editable={!saving}
              multiline
            />

            <Text style={styles.label}>Date</Text>
            <View style={styles.dateRow}>
              <View style={styles.tabBar}>
                <TouchableOpacity
                  style={[
                    styles.tab,
                    dateTab === 'weekday' && styles.tabActive,
                  ]}
                  onPress={() => switchDateTab('weekday')}
                  disabled={saving}>
                  <Text
                    style={[
                      styles.tabText,
                      dateTab === 'weekday' && styles.tabTextActive,
                    ]}>
                    Weekday
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.tab,
                    dateTab === 'calendar' && styles.tabActive,
                  ]}
                  onPress={() => switchDateTab('calendar')}
                  disabled={saving}>
                  <Text
                    style={[
                      styles.tabText,
                      dateTab === 'calendar' && styles.tabTextActive,
                    ]}>
                    Pick date
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.tabPanel}>
                {dateTab === 'weekday' ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.weekdayStrip}
                    style={styles.weekdayScroll}>
                    {WEEKDAY_OPTIONS.map(option => {
                      const isSelected = selectedWeekdays.includes(
                        option.dayIndex,
                      );
                      return (
                        <TouchableOpacity
                          key={option.dayIndex}
                          style={[
                            styles.weekdayBtn,
                            isSelected && styles.weekdayBtnActive,
                          ]}
                          onPress={() => toggleWeekday(option.dayIndex)}
                          disabled={saving}>
                          <Text
                            style={[
                              styles.weekdayBtnText,
                              isSelected && styles.weekdayBtnTextActive,
                            ]}>
                            {option.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                ) : (
                  <TouchableOpacity
                    style={styles.dateTabSelector}
                    onPress={() => setPickerMode('date')}
                    disabled={saving}>
                    <Text style={styles.selectorText}>
                      {formatDateLabel(date)}
                    </Text>
                    <Text style={styles.selectorHint}>Edit</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {dateTab === 'calendar' && pickerMode === 'date' ? (
              <DateTimePicker
                value={date}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onValueChange={onDateTimeValueChange}
                onDismiss={onPickerDismiss}
                minimumDate={new Date()}
              />
            ) : null}

            <Text style={styles.label}>Time</Text>
            <TouchableOpacity
              style={styles.selector}
              onPress={() => setPickerMode('time')}
              disabled={saving}>
              <Text style={styles.selectorText}>{formatTimeLabel(time)}</Text>
              <Text style={styles.selectorHint}>Edit</Text>
            </TouchableOpacity>

            {pickerMode === 'time' ? (
              <DateTimePicker
                value={time}
                mode="time"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onValueChange={onDateTimeValueChange}
                onDismiss={onPickerDismiss}
              />
            ) : null}

            {formError ? (
              <Text style={styles.formError}>{formError}</Text>
            ) : null}

            {isEditing && onDelete ? (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={handleDelete}
                disabled={saving}>
                <Text style={styles.deleteBtnText}>Delete reminder</Text>
              </TouchableOpacity>
            ) : null}

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.cancelBtn]}
                onPress={onClose}
                disabled={saving}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.saveBtn]}
                onPress={handleSave}
                disabled={saving}>
                <Text style={styles.saveBtnText}>
                  {saving ? 'Saving…' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  keyboard: {
    width: '100%',
  },
  card: {
    backgroundColor: calm.card,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: calm.borderLight,
  },
  headerBand: {
    backgroundColor: calm.headerBand,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: calm.border,
  },
  heading: {
    fontSize: 20,
    fontWeight: '700',
    color: calm.textPrimary,
    letterSpacing: 0.2,
  },
  dialogBody: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 20,
    backgroundColor: calm.surface,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: calm.textSecondary,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: calm.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    fontSize: 16,
    color: calm.textPrimary,
    backgroundColor: calm.card,
  },
  messageInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  dateRow: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: calm.border,
    borderRadius: 10,
    backgroundColor: calm.card,
    overflow: 'hidden',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: calm.borderLight,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: calm.headerBand,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    backgroundColor: calm.card,
    borderBottomColor: calm.accent,
  },
  /** Fixed height so Weekday vs Pick date tab does not resize the dialog. */
  tabPanel: {
    height: 52,
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: calm.textMuted,
  },
  tabTextActive: {
    color: calm.textPrimary,
  },
  weekdayScroll: {
    flexGrow: 0,
    maxHeight: 52,
  },
  weekdayStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 8,
    minHeight: 52,
  },
  weekdayBtn: {
    minWidth: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: calm.borderLight,
    alignItems: 'center',
  },
  weekdayBtnActive: {
    backgroundColor: calm.accent,
  },
  weekdayBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: calm.textSecondary,
  },
  weekdayBtnTextActive: {
    color: '#fff',
  },
  dateTabSelector: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    height: 52,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  selectorText: {
    fontSize: 16,
    color: calm.textPrimary,
    flex: 1,
  },
  selectorHint: {
    fontSize: 14,
    color: calm.accent,
    fontWeight: '600',
  },
  formError: {
    color: '#b00020',
    marginTop: 12,
    fontSize: 14,
  },
  deleteBtn: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#fca5a5',
    backgroundColor: '#fef2f2',
  },
  deleteBtnText: {
    color: '#b91c1c',
    fontWeight: '600',
    fontSize: 15,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelBtn: {
    backgroundColor: calm.borderLight,
  },
  cancelBtnText: {
    color: calm.textSecondary,
    fontWeight: '600',
    fontSize: 15,
  },
  saveBtn: {
    backgroundColor: calm.accent,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
});