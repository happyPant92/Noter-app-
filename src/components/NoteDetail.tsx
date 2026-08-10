import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Note } from '../types';

export function NoteDetail({ note, onBack }: { note: Note; onBack: () => void }) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backText}>{'< Back'}</Text>
      </TouchableOpacity>
      <Text style={styles.title}>{note.sourceChat}</Text>
      <Text style={styles.dateRange}>
        {note.startTime.toLocaleString()} - {note.endTime.toLocaleString()}
      </Text>
      <ScrollView style={styles.messages}>
        {note.messages.map((m, i) => (
          <View key={i} style={styles.messageBlock}>
            {m.sender && <Text style={styles.sender}>{m.sender}</Text>}
            <Text style={m.type === 'deleted' ? styles.deletedText : styles.messageText}>
              {m.type === 'deleted' ? '(message deleted)' : m.text}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  backBtn: { marginBottom: 8 },
  backText: { fontSize: 16, color: '#2b6cb0' },
  title: { fontSize: 20, fontWeight: '700' },
  dateRange: { fontSize: 13, color: '#888', marginBottom: 12 },
  messages: { flex: 1 },
  messageBlock: { marginBottom: 14 },
  sender: { fontSize: 13, fontWeight: '600', color: '#2b6cb0', marginBottom: 2 },
  messageText: { fontSize: 15, lineHeight: 21 },
  deletedText: { fontSize: 15, fontStyle: 'italic', color: '#999' },
});
