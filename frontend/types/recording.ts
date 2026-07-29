export interface Recording {
  id: string;
  uri?: string; // Optional for text notes
  name: string;
  duration?: number; // Optional for text notes
  createdAt: string;
  type: 'audio' | 'text';
  content?: string; // For text notes
  date: string; // Date in YYYY-MM-DD format for easier filtering
}