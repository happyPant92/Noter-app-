import { ParsedMessage, MessageType } from './types';

// Android export line, e.g.:
//   12/03/24, 9:41 pm - Priya: Kal milte hain
//   12/03/24, 21:41 - Priya: Kal milte hain
const ANDROID_LINE =
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s(\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u202F][APap][Mm])?)\s-\s(?:([^:]+):\s)?(.*)$/;

// iOS export line, e.g.:
//   [12/03/24, 9:41:02 PM] Priya: Kal milte hain
const IOS_LINE =
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4}),\s(\d{1,2}:\d{2}:\d{2}(?:[\s\u202F][APap][Mm])?)\]\s(?:([^:]+):\s)?(.*)$/;

const MEDIA_PATTERNS = /(<Media omitted>|\(file attached\)|image omitted|video omitted|audio omitted|GIF omitted|sticker omitted|Contact card omitted|document omitted)/i;
const DELETED_PATTERNS = /^(This message was deleted|You deleted this message)$/i;

function parseDate(dateStr: string, timeStr: string): Date {
  // Assumes DD/MM/YY(YY) — standard for India-locale WhatsApp exports.
  const [d, m, yRaw] = dateStr.split('/').map((s) => parseInt(s, 10));
  const y = yRaw < 100 ? 2000 + yRaw : yRaw;

  const cleanedTime = timeStr.replace('\u202F', ' ').trim();
  const ampmMatch = cleanedTime.match(/([APap][Mm])$/);
  let [h, min, sec] = cleanedTime.replace(/[\s\u202F]?[APap][Mm]$/, '').split(':').map((s) => parseInt(s, 10));
  sec = sec || 0;

  if (ampmMatch) {
    const isPM = ampmMatch[1].toLowerCase() === 'pm';
    if (isPM && h !== 12) h += 12;
    if (!isPM && h === 12) h = 0;
  }

  return new Date(y, m - 1, d, h, min, sec);
}

function classify(text: string): MessageType {
  if (DELETED_PATTERNS.test(text.trim())) return 'deleted';
  if (MEDIA_PATTERNS.test(text)) return 'media';
  return 'text';
}

/**
 * Parses a raw WhatsApp .txt export into an ordered list of messages.
 * Handles Android and iOS export formats, multi-line messages, media
 * placeholders, deleted messages, and system messages (no sender).
 */
export function parseWhatsAppExport(raw: string): ParsedMessage[] {
  // Strip BOM if present, normalize line endings.
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const lines = text.split('\n');

  const messages: ParsedMessage[] = [];

  for (const line of lines) {
    const androidMatch = line.match(ANDROID_LINE);
    const iosMatch = line.match(IOS_LINE);
    const match = androidMatch || iosMatch;

    if (match) {
      const [, dateStr, timeStr, sender, body] = match;
      const timestamp = parseDate(dateStr, timeStr);
      const isSystem = !sender;
      messages.push({
        timestamp,
        sender: sender ? sender.trim() : null,
        text: body,
        type: isSystem ? 'system' : classify(body),
      });
    } else if (messages.length > 0 && line.trim() !== '') {
      // Continuation of a multi-line message — append to the previous one.
      const prev = messages[messages.length - 1];
      prev.text += '\n' + line;
      if (prev.type === 'text') prev.type = classify(prev.text);
    }
    // Blank lines and any pre-first-message stray lines are dropped.
  }

  return messages;
}
