export interface MoodEntry {
  id: string;
  date: string; // ISO string
  learning: number; // 0-10
  anxiety: number; // 0-10
  love: number; // 0-10
  note: string;
  events?: string; // Specific events leading to emotions
  completedTasks?: string[]; // IDs of tasks completed this day
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

export interface DailyTask {
  id: string;
  text: string;
  completed: boolean;
}

export const STORAGE_KEY = 'zen_mood_data_v2';
export const ACHIEVEMENTS_KEY = 'zen_achievements';
export const TASKS_KEY = 'zen_daily_tasks';
