import React, { useState, useEffect, useCallback } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';

import { Note } from './src/types';
import { getDb, listAllNotes, searchNotes } from './src/db';
import { importWhatsAppFile } from './src/importChat';
import { NoteListItem } from './src/components/NoteListItem';
import { NoteDetail } from './src/components/NoteDetail';
import { NewNoteScreen } from './src/components/NewNoteScreen';

type View_ = { screen: 'list' } | { screen: 'detail'; note: Note } | { screen: 'new' };

function Home() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
  const [ready, setReady] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View_>({ screen: 'list' });
  const [importing, setImporting] = useState(false);

  const refresh = useCallback(async (q: string) => {
    const results = q.trim() ? await searchNotes(q) : await listAllNotes();
    setNotes(results);
  }, []);

  useEffect(() => {
    (async () => {
      await getDb();
      await refresh('');
      setReady(true);
    })();
  }, [refresh]);

  // Handle an incoming WhatsApp export shared into the app.
  useEffect(() => {
    if (!hasShareIntent || !shareIntent?.files?.length) return;
    (async () => {
      setImporting(true);
      try {
        const file = shareIntent.files![0];
        const result = await importWhatsAppFile(file.path, file.fileName || 'Imported Chat.txt');
        await refresh(query);
        Alert.alert(
          'Import complete',
          `${result.chatName}: ${result.messagesParsed} messages -> ${result.notesCreated} new notes`
        );
      } catch (e: any) {
        Alert.alert('Import failed', e?.message ?? String(e));
      } finally {
        setImporting(false);
        resetShareIntent();
      }
    })();
  }, [hasShareIntent, shareIntent, resetShareIntent, refresh, query]);

  useEffect(() => {
    if (ready) refresh(query);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready || importing) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" />
        {importing && <Text style={styles.importingText}>Importing chat...</Text>}
      </SafeAreaView>
    );
  }

  if (view.screen === 'detail') {
    return (
      <SafeAreaView style={styles.flex}>
        <NoteDetail note={view.note} onBack={() => setView({ screen: 'list' })} />
      </SafeAreaView>
    );
  }

  if (view.screen === 'new') {
    return (
      <SafeAreaView style={styles.flex}>
        <NewNoteScreen
          onDone={async () => {
            await refresh(query);
            setView({ screen: 'list' });
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notes</Text>
        <TouchableOpacity style={styles.newBtn} onPress={() => setView({ screen: 'new' })}>
          <Text style={styles.newBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>
      <TextInput
        style={styles.search}
        placeholder="Search notes (Hindi ya English)"
        value={query}
        onChangeText={setQuery}
      />
      {notes.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            No notes yet. Share a WhatsApp chat export to this app, or tap + New.
          </Text>
        </View>
      ) : (
        <FlatList
          data={notes}
          keyExtractor={(n) => n.id}
          renderItem={({ item }) => (
            <NoteListItem note={item} onPress={() => setView({ screen: 'detail', note: item })} />
          )}
        />
      )}
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ShareIntentProvider>
      <Home />
    </ShareIntentProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  importingText: { marginTop: 12, color: '#666' },
  emptyText: { textAlign: 'center', color: '#888', fontSize: 15, lineHeight: 22 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  headerTitle: { fontSize: 24, fontWeight: '700' },
  newBtn: { backgroundColor: '#2b6cb0', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  newBtnText: { color: 'white', fontWeight: '600' },
  search: {
    margin: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    fontSize: 15,
  },
});
