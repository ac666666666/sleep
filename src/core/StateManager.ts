import { UserState, ActivityType } from '../types';
import { DataStore } from '../storage/DataStore';
import { TEST_MODE } from '../config/testMode';

/**
 * 状态管理模块
 * 负责维护用户当前状态
 */
export class StateManager {
  private dataStore: DataStore;
  private state: UserState | null = null;

  constructor(dataStore: DataStore) {
    this.dataStore = dataStore;
  }

  /**
   * 初始化状态
   */
  async initialize(): Promise<void> {
    this.state = await this.dataStore.getUserState();

    // 如果是新的一天或首次使用，重置状态
    if (this.dataStore.shouldResetDaily(this.state)) {
      this.state = {
        lastActivityTime: Date.now(),
        continuousMinutes: 0,
        todayStats: this.dataStore.createTodayStats(),
        isOnBreak: false
      };
      await this.persist();
    }
  }

  /**
   * 获取当前状态
   */
  getState(): UserState {
    if (!this.state) {
      throw new Error('StateManager not initialized');
    }
    return this.state;
  }

  /**
   * 更新活动时间
   */
  async updateActivity(activityType: ActivityType = ActivityType.CODING): Promise<void> {
    if (!this.state) return;

    const now = Date.now();
    this.state.lastActivityTime = now;

    // 如果没有当前会话，创建新会话
    if (!this.state.currentSession) {
      this.state.currentSession = this.dataStore.createSession(activityType);
    }

    await this.persist();
  }

  /**
   * 增加活跃分钟数
   */
  async incrementActiveMinutes(): Promise<void> {
    if (!this.state) return;

    // 测试模式下按秒计算，正常模式按分钟计算
    const increment = TEST_MODE ? (1/60) : 1; // 测试模式: 1/60分钟 = 1秒

    // 增加连续工作时间
    if (!this.state.isOnBreak) {
      this.state.continuousMinutes += increment;
    }

    // 更新今日统计
    this.state.todayStats.totalActiveMinutes += increment;
    this.state.todayStats.codingMinutes += increment;

    // 更新当前会话
    if (this.state.currentSession) {
      this.state.currentSession.activeMinutes += increment;
    }

    await this.persist();
  }

  /**
   * 开始休息
   */
  async startBreak(): Promise<void> {
    if (!this.state) return;

    // 结束当前会话
    if (this.state.currentSession) {
      this.state.currentSession.endTime = Date.now();
      this.state.todayStats.sessions.push(this.state.currentSession);
      this.state.currentSession = undefined;
    }

    // 重置连续工作时间
    this.state.continuousMinutes = 0;
    this.state.isOnBreak = true;

    await this.persist();
  }

  /**
   * 结束休息
   */
  async endBreak(): Promise<void> {
    if (!this.state) return;

    this.state.isOnBreak = false;
    this.state.currentSession = this.dataStore.createSession(ActivityType.CODING);

    await this.persist();
  }

  /**
   * 记录提醒
   */
  async recordReminder(): Promise<void> {
    if (!this.state) return;

    this.state.lastReminderTime = Date.now();
    this.state.todayStats.remindersShown++;

    await this.persist();
  }

  /**
   * 更新疲劳评分
   */
  async updateFatigueScore(score: number): Promise<void> {
    if (!this.state) return;

    this.state.todayStats.fatigueScore = score;
    await this.persist();
  }

  /**
   * 持久化状态
   */
  private async persist(): Promise<void> {
    if (this.state) {
      await this.dataStore.saveUserState(this.state);
    }
  }

  /**
   * 重置今日数据
   */
  async resetToday(): Promise<void> {
    await this.dataStore.resetToday();
    await this.initialize();
  }
}
