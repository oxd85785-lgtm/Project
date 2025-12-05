
export interface User {
  email: string;
  name: string;
  password?: string; // Added for local auth simulation
  totalStudyHours: number;
  studySessions: { date: string; hours: number; subject: string }[];
}

export interface Task {
  id: string;
  subject: string;
  description: string;
  isCompleted: boolean;
  durationMinutes: number; // Allocated time
  remainingSeconds: number;
  isTimerRunning: boolean;
}

export interface Badge {
  id: number;
  name: string;
  requiredHours: number;
  icon: string;
}

export interface LeaderboardEntry {
  name: string;
  hours: number;
  isCurrentUser: boolean;
}

export enum AppState {
  AUTH = 'AUTH',
  ONBOARDING = 'ONBOARDING', // "Did you finish the curriculum?"
  BANNED = 'BANNED',
  PLANNING = 'PLANNING',
  DASHBOARD = 'DASHBOARD',
  STATS = 'STATS',
  PROFILE = 'PROFILE' // Added Profile state
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}