
export enum Screen {
  Home = 'Home',
  Journal = 'Journal',
  Audio = 'Audio',
  Profile = 'Profile',
}

export interface JournalEntry {
  id: number;
  date: string;
  text: string;
  moodScore: number; // 1-5
  tags?: string[];
  isExpanded?: boolean;
}

export interface AudioTrack {
  id: number;
  title: string;
  duration: string;
  mood: 'Calm' | 'Confidence' | 'Sleep' | 'Gratitude' | 'Focus';
}

export interface Affirmation {
  id: number;
  text: string;
  isFavorited: boolean;
}
