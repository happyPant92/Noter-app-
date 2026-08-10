export type MessageType = 'text' | 'media' | 'deleted' | 'system';

export interface ParsedMessage {
  timestamp: Date;
  sender: string | null; // null for system messages (no sender)
  text: string;
  type: MessageType;
}

export interface Note {
  id: string;
  sourceChat: string;
  startTime: Date;
  endTime: Date;
  messages: ParsedMessage[];
  noteType: 'imported' | 'manual';
  searchText: string; // flattened + normalized, for indexing
}

export interface SegmentationOptions {
  /** Gap (ms) after which a new session/note starts. Default 3 hours. */
  sessionGapMs: number;
  /** Sessions with fewer messages than this get merged into a neighbor. Default 3. */
  minMessagesPerNote: number;
}

export const DEFAULT_SEGMENTATION_OPTIONS: SegmentationOptions = {
  sessionGapMs: 3 * 60 * 60 * 1000,
  minMessagesPerNote: 3,
};
