// Shared types for the journaling app
export type Mood = "very_sad" | "sad" | "neutral" | "happy" | "very_happy";

export interface MoodCheckIn {
  id: string;
  timestamp: number; // ms epoch
  mood: Mood;
  slider: number; // 0-100
  isDecoy?: boolean;
}

export interface JournalEntry {
  id: string;
  createdAt: number;
  updatedAt: number;
  moodId?: string; // link to MoodCheckIn
  content: string; // plain text content
  images?: string[]; // data URLs for now
  voiceBlobUrl?: string; // object URL (transient) or base64 when persisted
  promptId?: string;
  isDecoy?: boolean; // for decoy journal segregation
}

export interface Settings {
  id: "settings";
  theme: "system" | "light" | "dark" | "pastel";
  fontScale: number; // 0.8 - 1.4
  passcodeHash?: string; // simple SHA-256 hex of passcode
  useBiometrics?: boolean;
  decoyEnabled?: boolean;
}

export interface SyncQueueItem {
  id: string;
  type: "mood" | "entry" | "delete";
  payload: any;
  createdAt: number;
}
