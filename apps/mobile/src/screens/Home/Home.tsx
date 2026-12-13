import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { calm } from '../../theme/calmColors';
import type { Reminder } from '@voice-reminder/backend';
import AddReminderDialog, {
  type ReminderFormValues,
} from '../../components/AddReminderDialog';
import { getLocalBackend } from '../../backend/localBackend';
import {
  formatReminderSchedule,
  formatReminderTileName,
} from '../../utils/reminderDisplay';

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(
    null,
  );
  const [saving, setSaving] = useState(false);

  const closeDialog = useCallback(() => {
    if (saving) {
      return;
    }
    setDialogOpen(false);
    setEditingReminder(null);
  }, [saving]);

  const openCreateDialog = useCallback(() => {
    setEditingReminder(null);
    setDialogOpen(true);
  }, []);

  const openEditDialog = useCallback((reminder: Reminder) => {
    setEditingReminder(reminder);
    setDialogOpen(true);
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const backend = await getLocalBackend();
      setReminders(await backend.listReminders());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load reminders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleSaveReminder = useCallback(
    async (values: ReminderFormValues) => {
      setSaving(true);
      setError(null);
      try {
        const backend = await getLocalBackend();
        const payload = {
          name: values.name,
          title: values.title,
          scheduleType: values.scheduleType,
          weekdays: values.weekdays,
          scheduledAt: values.scheduledAt,
        };
        if (values.id) {
          await backend.updateReminder(values.id, payload);
        } else {
          await backend.createReminder(payload);
        }
        closeDialog();
        await refresh();
      } catch (e) {
        setError(
          e instanceof Error ? e.message : 'Could not save reminder',
        );
      } finally {
        setSaving(false);
      }
    },
    [refresh, closeDialog],
  );

  const handleDeleteReminder = useCallback(
    async (id: string) => {
      setSaving(true);
      setError(null);
      try {
        const backend = await getLocalBackend();
        await backend.deleteReminder(id);
        closeDialog();
        await refresh();
      } catch (e) {
        setError(
          e instanceof Error ? e.message : 'Could not delete reminder',
        );
      } finally {
        setSaving(false);
      }
    },
    [refresh, closeDialog],
  );

  if (loading && reminders.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={calm.accent} />
        <Text style={styles.loadingTitle}>Loading…</Text>
        <Text style={styles.muted}>
          First open can take up to a minute while Metro builds the bundle.
        </Text>
      </View>
    );
  }

  const reminderCount = reminders.length;
  const countLabel =
    reminderCount === 0
      ? 'Nothing scheduled yet'
      : reminderCount === 1
        ? '1 reminder'
        : `${reminderCount} reminders`;

  return (
    <View style={styles.container}>
      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>Your reminders</Text>
        <Text style={styles.sectionSubtitle}>{countLabel}</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        style={styles.list}
        data={reminders}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>A quiet list</Text>
            <Text style={styles.muted}>
              No reminders yet. Tap Add reminder below when you are ready.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardAccent} />
            <View style={styles.cardRow}>
              <View style={styles.cardBody}>
                <Text style={styles.title}>
                  {formatReminderTileName(item)}
                </Text>
                <Text style={styles.meta}>
                  {formatReminderSchedule(item)}
                </Text>
                {item.completed ? (
                  <View style={styles.badgePill}>
                    <Text style={styles.badge}>Done</Text>
                  </View>
                ) : null}
              </View>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => openEditDialog(item)}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${formatReminderTileName(item)}`}>
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
      <TouchableOpacity
        style={styles.button}
        onPress={openCreateDialog}>
        <Text style={styles.buttonText}>Add reminder</Text>
      </TouchableOpacity>

      <AddReminderDialog
        visible={dialogOpen}
        saving={saving}
        editingReminder={editingReminder}
        onClose={closeDialog}
        onSave={handleSaveReminder}
        onDelete={handleDeleteReminder}
      />
    </View>
  );
}

const cardShadow =
  Platform.OS === 'ios'
    ? {
        shadowColor: calm.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      }
    : { elevation: 2 };

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: calm.canvas,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: calm.canvas,
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: calm.textPrimary,
  },
  listHeader: {
    backgroundColor: calm.surface,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginBottom: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: calm.borderLight,
    ...cardShadow,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: calm.textPrimary,
    letterSpacing: 0.3,
  },
  sectionSubtitle: {
    marginTop: 4,
    fontSize: 14,
    color: calm.textMuted,
    fontWeight: '500',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 12,
    flexGrow: 1,
  },
  muted: {
    color: calm.textMuted,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  emptyCard: {
    backgroundColor: calm.surface,
    borderRadius: 14,
    padding: 24,
    marginTop: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: calm.borderLight,
    borderStyle: 'dashed',
  },
  emptyTitle: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: calm.accentMuted,
  },
  error: {
    color: calm.danger,
    marginBottom: 8,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: calm.card,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: calm.borderLight,
    overflow: 'hidden',
    ...cardShadow,
  },
  cardAccent: {
    width: 4,
    backgroundColor: calm.accentMuted,
  },
  cardRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  editBtn: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: calm.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: calm.border,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: calm.accent,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: calm.textPrimary,
    letterSpacing: 0.15,
  },
  meta: {
    marginTop: 6,
    fontSize: 13,
    color: calm.textSecondary,
    lineHeight: 19,
  },
  badgePill: {
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: calm.headerBand,
  },
  badge: {
    fontSize: 12,
    color: calm.accent,
    fontWeight: '600',
  },
  button: {
    backgroundColor: calm.accent,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
    ...cardShadow,
  },
  buttonText: {
    color: '#f8faf9',
    fontWeight: '600',
    fontSize: 16,
    letterSpacing: 0.2,
  },
});