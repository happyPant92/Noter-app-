import * as SQLite from 'expo-sqlite';
import { Note, ParsedMessage } from './types';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await SQLite.openDatabaseAsync('notes.db');

  await dbInstance.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      sourceChat TEXT NOT NULL,
      startTime INTEGER NOT NULL,
      endTime INTEGER NOT NULL,
      messagesJson TEXT NOT NULL,
      noteType TEXT NOT NULL
    );

    -- unicode61 tokenizer handles both Devanagari and Latin script reasonably.
    CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
      id UNINDEXED,
      sourceChat,
      searchText,
      tokenize = 'unicode61'
    );
  `);

  return dbInstance;
}

/** Inserts notes from an import, skipping any that already exist (by id). */
export async function insertNotes(notes: Note[]): Promise<number> {
  const db = await getDb();
  let inserted = 0;

  for (const note of notes) {
    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM notes WHERE id = ?',
      [note.id]
    );
    if (existing) continue;

    await db.runAsync(
      'INSERT INTO notes (id, sourceChat, startTime, endTime, messagesJson, noteType) VALUES (?, ?, ?, ?, ?, ?)',
      [
        note.id,
        note.sourceChat,
        note.startTime.getTime(),
        note.endTime.getTime(),
        JSON.stringify(note.messages),
        note.noteType,
      ]
    );
    await db.runAsync(
      'INSERT INTO notes_fts (id, sourceChat, searchText) VALUES (?, ?, ?)',
      [note.id, note.sourceChat, note.searchText]
    );
    inserted++;
  }

  return inserted;
}

export async function insertManualNote(text: string, title: string): Promise<Note> {
  const now = new Date();
  const id = `manual-${now.getTime()}`;
  const message: ParsedMessage = { timestamp: now, sender: null, text, type: 'text' };
  const note: Note = {
    id,
    sourceChat: title || 'Note',
    startTime: now,
    endTime: now,
    messages: [message],
    noteType: 'manual',
    searchText: text.normalize('NFC').toLowerCase(),
  };
  await insertNotes([note]);
  return note;
}

interface NoteRow {
  id: string;
  sourceChat: string;
  startTime: number;
  endTime: number;
  messagesJson: string;
  noteType: 'imported' | 'manual';
}

function rowToNote(row: NoteRow, searchText = ''): Note {
  return {
    id: row.id,
    sourceChat: row.sourceChat,
    startTime: new Date(row.startTime),
    endTime: new Date(row.endTime),
    messages: JSON.parse(row.messagesJson).map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) })),
    noteType: row.noteType,
    searchText,
  };
}

export async function listAllNotes(): Promise<Note[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<NoteRow>('SELECT * FROM notes ORDER BY startTime DESC');
  return rows.map((r) => rowToNote(r));
}

export async function searchNotes(query: string): Promise<Note[]> {
  const db = await getDb();
  const trimmed = query.normalize('NFC').trim();
  if (!trimmed) return listAllNotes();

  // FTS5 prefix search on each token, so partial words (typing-as-you-go) still match.
  const ftsQuery = trimmed
    .split(/\s+/)
    .map((w) => `${w.replace(/["*]/g, '')}*`)
    .join(' ');

  const rows = await db.getAllAsync<NoteRow & { searchText: string }>(
    `SELECT notes.*, notes_fts.searchText FROM notes_fts
     JOIN notes ON notes.id = notes_fts.id
     WHERE notes_fts MATCH ?
     ORDER BY notes.startTime DESC`,
    [ftsQuery]
  );
  return rows.map((r) => rowToNote(r, r.searchText));
}
