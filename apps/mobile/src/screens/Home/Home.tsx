import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { Reminder } from '@voice-reminder/backend';
import { getLocalBackend } from '../../backend/localBackend';

function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return d.toLocaleString();
}

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [error, setError] = useState<string | null>(null);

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

  const seedDemo = async () => {
    setLoading(true);
    try {
      const backend = await getLocalBackend();
      const inOneHour = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      await backend.createReminder({
        title: 'Sample voice reminder',
        scheduledAt: inOneHour,
      });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create reminder');
      setLoading(false);
    }
  };

  if (loading && reminders.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
        <Text style={styles.muted}>Starting local backend…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.lead}>
        All data stays on this device — no external server required.
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={reminders}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <Text style={styles.muted}>No reminders yet. Add a sample below.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.meta}>{formatWhen(item.scheduledAt)}</Text>
            {item.completed ? (
              <Text style={styles.badge}>Done</Text>
            ) : null}
          </View>
        )}
      />
      <TouchableOpacity style={styles.button} onPress={seedDemo}>
        <Text style={styles.buttonText}>Add sample reminder</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f7f8fa',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  lead: {
    fontSize: 14,
    color: '#444',
    marginBottom: 12,
  },
  muted: {
    color: '#666',
    textAlign: 'center',
    marginVertical: 24,
  },
  error: {
    color: '#b00020',
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#dde1e6',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111',
  },
  meta: {
    marginTop: 4,
    fontSize: 13,
    color: '#555',
  },
  badge: {
    marginTop: 8,
    fontSize: 12,
    color: '#0d6efd',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#111827',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
});