import * as FileSystem from 'expo-file-system';
import { parseWhatsAppExport } from './parser';
import { segmentIntoNotes } from './segmentation';
import { insertNotes } from './db';

export interface ImportResult {
  chatName: string;
  messagesParsed: number;
  notesCreated: number;
}

/**
 * Given a file path from a share intent (or a manual file picker), reads
 * the WhatsApp .txt export, parses + segments it, and stores the result.
 */
export async function importWhatsAppFile(
  filePath: string,
  fileName: string
): Promise<ImportResult> {
  const raw = await FileSystem.readAsStringAsync(filePath, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  // "WhatsApp Chat with Priya.txt" -> "Priya"
  const chatName = fileName
    .replace(/^WhatsApp Chat with\s*/i, '')
    .replace(/\.txt$/i, '')
    .trim() || 'Imported Chat';

  const messages = parseWhatsAppExport(raw);
  if (messages.length === 0) {
    throw new Error('No messages found — is this a WhatsApp chat export .txt file?');
  }

  const notes = segmentIntoNotes(messages, chatName);
  const notesCreated = await insertNotes(notes);

  return {
    chatName,
    messagesParsed: messages.length,
    notesCreated,
  };
}
