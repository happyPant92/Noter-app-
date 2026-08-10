import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { insertManualNote } from '../db';

export function NewNoteScreen({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!body.trim()) return;
    setSaving(true);
    try {
      await insertManualNote(body, title);
      onDone();
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onDone} style={styles.backBtn}>
        <Text style={styles.backText}>{'< Cancel'}</Text>
      </TouchableOpacity>
      <TextInput
        style={styles.titleInput}
        placeholder="Title (optional)"
        value={title}
        onChangeText={setTitle}
      />
      <TextInput
        style={styles.bodyInput}
        placeholder="Type your note... (Hindi ya English, dono chalega)"
        value={body}
        onChangeText={setBody}
        multiline
        autoFocus
      />
      <TouchableOpacity
        style={[styles.saveBtn, !body.trim() && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={!body.trim() || saving}
      >
        <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  backBtn: { marginBottom: 12 },
  backText: { fontSize: 16, color: '#2b6cb0' },
  titleInput: {
    fontSize: 18,
    fontWeight: '600',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    paddingVertical: 8,
    marginBottom: 12,
  },
  bodyInput: { flex: 1, fontSize: 16, lineHeight: 22, textAlignVertical: 'top' },
  saveBtn: {
    backgroundColor: '#2b6cb0',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  saveBtnDisabled: { backgroundColor: '#aac4dc' },
  saveBtnText: { color: 'white', fontSize: 16, fontWeight: '600' },
});
