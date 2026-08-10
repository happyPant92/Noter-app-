import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Note } from '../types';

function preview(note: Note): string {
  const lastText = [...note.messages].reverse().find((m) => m.type === 'text' || m.type === 'media');
  return lastText ? lastText.text.replace(/\n/g, ' ').slice(0, 80) : '';
}

export function NoteListItem({ note, onPress }: { note: Note; onPress: () => void }) {
  const isSameDay = note.startTime.toDateString() === note.endTime.toDateString();
  const dateLabel = isSameDay
    ? note.startTime.toLocaleDateString()
    : `${note.startTime.toLocaleDateString()} - ${note.endTime.toLocaleDateString()}`;

  return (
    <TouchableOpacity style={styles.row} onPress={onPress}>
      <View style={styles.rowTop}>
        <Text style={styles.chatName} numberOfLines={1}>{note.sourceChat}</Text>
        <Text style={styles.badge}>{note.noteType === 'manual' ? 'Note' : `${note.messages.length} msgs`}</Text>
      </View>
      <Text style={styles.preview} numberOfLines={2}>{preview(note)}</Text>
      <Text style={styles.date}>{dateLabel}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd',
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chatName: { fontSize: 16, fontWeight: '600', flexShrink: 1 },
  badge: { fontSize: 12, color: '#888' },
  preview: { fontSize: 14, color: '#444', marginTop: 4 },
  date: { fontSize: 12, color: '#999', marginTop: 4 },
});
