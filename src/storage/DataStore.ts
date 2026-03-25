import * as vscode from 'vscode';
import { DailyStats, UserState, Session, ActivityType } from '../types';

/**
 * 数据持久化模块
 * 使用 VSCode globalState 存储数据
 */
export class DataStore {
  private context: vscode.ExtensionContext;
  private readonly STORAGE_KEY = 'sleepSkills.data';

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  /**
   * 获取用户状态
   */
  async getUserState(): Promise<UserState | null> {
    return this.context.globalState.get<UserState>(this.STORAGE_KEY) ?? null;
  }

  /**
   * 保存用户状态
   */
  async saveUserState(state: UserState): Promise<void> {
    await this.context.globalState.update(this.STORAGE_KEY, state);
  }

  /**
   * 初始化今日统计
   */
  createTodayStats(): DailyStats {
    const today = new Date().toISOString().split('T')[0];
    return {
      date: today,
      totalActiveMinutes: 0,
      codingMinutes: 0,
      aiUsageMinutes: 0,
      breakMinutes: 0,
      sessions: [],
      fatigueScore: 0,
      remindersShown: 0
    };
  }

  /**
   * 创建新会话
   */
  createSession(activityType: ActivityType): Session {
    return {
      id: `session_${Date.now()}`,
      startTime: Date.now(),
      activeMinutes: 0,
      activityType
    };
  }

  /**
   * 检查是否需要重置（新的一天）
   */
  shouldResetDaily(state: UserState | null): boolean {
    if (!state) return true;
    
    const today = new Date().toISOString().split('T')[0];
    return state.todayStats.date !== today;
  }

  /**
   * 获取历史数据（可扩展）
   */
  async getHistoricalData(days: number = 7): Promise<DailyStats[]> {
    // 未来可以扩展为存储多天数据
    const current = await this.getUserState();
    return current ? [current.todayStats] : [];
  }

  /**
   * 清空今日数据
   */
  async resetToday(): Promise<void> {
    const state = await this.getUserState();
    if (state) {
      state.todayStats = this.createTodayStats();
      state.continuousMinutes = 0;
      state.currentSession = undefined;
      state.isOnBreak = false;
      await this.saveUserState(state);
    }
  }
}
