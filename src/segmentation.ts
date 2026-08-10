import { ParsedMessage, Note, SegmentationOptions, DEFAULT_SEGMENTATION_OPTIONS } from './types';

function buildSearchText(messages: ParsedMessage[]): string {
  const flattened = messages
    .filter((m) => m.type === 'text' || m.type === 'media')
    .map((m) => (m.sender ? `${m.sender}: ${m.text}` : m.text))
    .join('\n');
  // NFC normalization matters here — Devanagari text can arrive in
  // decomposed form depending on the source keyboard/device, and that
  // would silently break exact-substring search later.
  return flattened.normalize('NFC').toLowerCase();
}

function makeNoteId(sourceChat: string, startTime: Date): string {
  const slug = sourceChat.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return `${slug}-${startTime.getTime()}`;
}

/**
 * Groups parsed messages into Notes using time-gap session clustering.
 * A gap larger than `sessionGapMs` starts a new note. This naturally
 * captures day boundaries (overnight gaps exceed the threshold) without
 * needing separate day-based logic. Sessions smaller than
 * `minMessagesPerNote` are merged into whichever neighboring session is
 * closer in time, so a single stray message doesn't become its own note.
 */
export function segmentIntoNotes(
  messages: ParsedMessage[],
  sourceChat: string,
  options: SegmentationOptions = DEFAULT_SEGMENTATION_OPTIONS
): Note[] {
  if (messages.length === 0) return [];

  const sorted = [...messages].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  // Pass 1: split into raw sessions by gap.
  const rawSessions: ParsedMessage[][] = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i].timestamp.getTime() - sorted[i - 1].timestamp.getTime();
    if (gap > options.sessionGapMs) {
      rawSessions.push([sorted[i]]);
    } else {
      rawSessions[rawSessions.length - 1].push(sorted[i]);
    }
  }

  // Pass 2: merge undersized sessions into the nearer neighbor.
  const sessions: ParsedMessage[][] = [];
  for (const session of rawSessions) {
    if (session.length >= options.minMessagesPerNote || sessions.length === 0) {
      sessions.push(session);
      continue;
    }
    const prev = sessions[sessions.length - 1];
    const prevGap = session[0].timestamp.getTime() - prev[prev.length - 1].timestamp.getTime();
    const nextSession = rawSessions[rawSessions.indexOf(session) + 1];
    const nextGap = nextSession
      ? nextSession[0].timestamp.getTime() - session[session.length - 1].timestamp.getTime()
      : Infinity;

    if (prevGap <= nextGap) {
      prev.push(...session);
    } else if (nextSession) {
      // Merge forward: prepend to the next raw session in place so pass 2
      // picks it up correctly on its next iteration.
      nextSession.unshift(...session);
    } else {
      prev.push(...session); // no next session available, merge back
    }
  }

  return sessions.map((sessionMessages) => ({
    id: makeNoteId(sourceChat, sessionMessages[0].timestamp),
    sourceChat,
    startTime: sessionMessages[0].timestamp,
    endTime: sessionMessages[sessionMessages.length - 1].timestamp,
    messages: sessionMessages,
    noteType: 'imported' as const,
    searchText: buildSearchText(sessionMessages),
  }));
}
