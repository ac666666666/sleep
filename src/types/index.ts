/**
 * 核心类型定义
 */

// 用户活动类型
export enum ActivityType {
  CODING = 'coding',
  AI_USAGE = 'ai_usage',
  IDLE = 'idle',
  BREAK = 'break'
}

// 疲劳等级
export enum FatigueLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// 提醒类型
export enum ReminderType {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical'
}

// 会话记录
export interface Session {
  id: string;
  startTime: number;
  endTime?: number;
  activeMinutes: number;
  activityType: ActivityType;
  metadata?: Record<string, any>;
}

// 每日统计
export interface DailyStats {
  date: string; // YYYY-MM-DD
  totalActiveMinutes: number;
  codingMinutes: number;
  aiUsageMinutes: number;
  breakMinutes: number;
  sessions: Session[];
  fatigueScore: number;
  remindersShown: number;
}

// 用户状态
export interface UserState {
  currentSession?: Session;
  lastActivityTime: number;
  continuousMinutes: number;
  todayStats: DailyStats;
  lastReminderTime?: number;
  isOnBreak: boolean;
}

// 疲劳评分结果
export interface FatigueAssessment {
  score: number; // 0-100
  level: FatigueLevel;
  shouldRemind: boolean;
  reminderType: ReminderType;
  message: string;
  suggestions: string[];
}

// Skills API 响应
export interface SkillsResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: number;
}
