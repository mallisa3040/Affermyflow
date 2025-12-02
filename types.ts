
export enum Screen {
  Home = 'Home',
  Journal = 'Journal',
  Audio = 'Audio',
  Profile = 'Profile',
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface JournalEntry {
  id: number;
  date: string;
  text: string;
  moodScore: number; // 1-5
  tags?: string[];
  isExpanded?: boolean;
  audioData?: string; // Base64 Data URL
  audioDuration?: string; // e.g., "0:15"
}

export interface AudioTrack {
  id: number;
  title: string;
  duration: string;
  mood: string;
  audioUrl: string;
  isFavorite?: boolean;
  isCustom?: boolean;
}

export interface Affirmation {
  id: number;
  text: string;
  isFavorited: boolean;
}
