import * as vscode from 'vscode';
import { FatigueAssessment, FatigueLevel, ReminderType, UserState } from '../types';
import { TimeConfig } from '../config/testMode';

/**
 * 疲劳检测引擎
 * 基于多维度数据评估用户疲劳程度
 */
export class FatigueEngine {
  private config: vscode.WorkspaceConfiguration;

  constructor() {
    this.config = vscode.workspace.getConfiguration('sleepSkills');
  }

  /**
   * 评估疲劳程度
   */
  assess(state: UserState): FatigueAssessment {
    const score = this.calculateFatigueScore(state);
    const level = this.getFatigueLevel(score);
    const shouldRemind = this.shouldShowReminder(state, level);
    const reminderType = this.getReminderType(level);
    const message = this.getMessage(level, state);
    const suggestions = this.getSuggestions(level);

    return {
      score,
      level,
      shouldRemind,
      reminderType,
      message,
      suggestions
    };
  }

  /**
   * 计算疲劳评分 (0-100)
   */
  private calculateFatigueScore(state: UserState): number {
    let score = 0;

    // 1. 连续工作时间权重 (40%)
    const continuousMinutes = state.continuousMinutes;
    const reminderInterval = this.config.get<number>('reminderInterval', 30); // 正常模式默认 30
    const continuousScore = Math.min((continuousMinutes / reminderInterval) * 40, 40);
    score += continuousScore;

    console.log(`[FatigueEngine] continuous: ${continuousMinutes}, reminderInterval: ${reminderInterval}, continuousScore: ${continuousScore}`);

    // 2. 今日总工作时间权重 (30%)
    const totalMinutes = state.todayStats.totalActiveMinutes;
    const dailyLimit = this.config.get<number>('dailyLimit', 240); // 正常模式默认 240
    const totalScore = Math.min((totalMinutes / dailyLimit) * 30, 30);
    score += totalScore;

    // 3. 休息频率权重 (20%)
    const breakScore = this.calculateBreakScore(state);
    score += breakScore;

    // 4. 时间段权重 (10%) - 深夜工作增加疲劳
    const timeScore = this.calculateTimeScore();
    score += timeScore;

    return Math.min(Math.round(score), 100);
  }

  /**
   * 计算休息评分
   */
  private calculateBreakScore(state: UserState): number {
    const sessions = state.todayStats.sessions.length;
    if (sessions === 0) return 20; // 刚开始工作，休息充分
    
    // 会话越多，说明休息越频繁，疲劳度越低
    const breakFrequency = state.todayStats.totalActiveMinutes / Math.max(sessions, 1);
    if (breakFrequency > 120) return 20; // 很少休息
    if (breakFrequency > 60) return 10;
    return 0; // 休息频繁
  }

  /**
   * 计算时间段评分
   */
  private calculateTimeScore(): number {
    const hour = new Date().getHours();
    if (hour >= 22 || hour < 6) return 10; // 深夜/凌晨
    if (hour >= 20 || hour < 8) return 5;  // 晚上/早晨
    return 0; // 正常时间
  }

  /**
   * 获取疲劳等级
   */
  private getFatigueLevel(score: number): FatigueLevel {
    if (score >= 80) return FatigueLevel.CRITICAL;
    if (score >= 60) return FatigueLevel.HIGH;
    if (score >= 40) return FatigueLevel.MEDIUM;
    return FatigueLevel.LOW;
  }

  /**
   * 判断是否应该提醒
   */
  private shouldShowReminder(state: UserState, level: FatigueLevel): boolean {
    // 如果正在休息，不提醒
    if (state.isOnBreak) return false;

    // 检查提醒冷却时间（避免频繁提醒）
    if (state.lastReminderTime) {
      const timeSinceLastReminder = Date.now() - state.lastReminderTime;
      const cooldown = TimeConfig.REMINDER_COOLDOWN;
      if (timeSinceLastReminder < cooldown) return false;
    }

    // 根据疲劳等级决定
    const reminderInterval = this.config.get<number>('reminderInterval', 30); // 正常模式默认 30
    const strongReminderInterval = this.config.get<number>('strongReminderInterval', 60); // 正常模式默认 60

    console.log(`[FatigueEngine] level: ${level}, continuous: ${state.continuousMinutes}, reminderInterval: ${reminderInterval}`);

    if (level === FatigueLevel.CRITICAL) return true;
    if (level === FatigueLevel.HIGH && state.continuousMinutes >= strongReminderInterval) return true;
    if (level === FatigueLevel.MEDIUM && state.continuousMinutes >= reminderInterval) return true;

    return false;
  }

  /**
   * 获取提醒类型
   */
  private getReminderType(level: FatigueLevel): ReminderType {
    switch (level) {
      case FatigueLevel.CRITICAL:
        return ReminderType.CRITICAL;
      case FatigueLevel.HIGH:
        return ReminderType.WARNING;
      default:
        return ReminderType.INFO;
    }
  }

  /**
   * 获取提醒消息
   */
  private getMessage(level: FatigueLevel, state: UserState): string {
    const minutes = state.continuousMinutes;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const timeStr = hours > 0 ? `${hours}小时${mins}分钟` : `${mins}分钟`;

    switch (level) {
      case FatigueLevel.CRITICAL:
        return `⚠️ 你已经连续工作 ${timeStr} 了！强烈建议立即休息！`;
      case FatigueLevel.HIGH:
        return `⏰ 你已经工作 ${timeStr}，该休息一下了！`;
      case FatigueLevel.MEDIUM:
        return `💡 工作 ${timeStr}，考虑站起来走走？`;
      default:
        return `✨ 保持良好的工作节奏！`;
    }
  }

  /**
   * 获取建议
   */
  private getSuggestions(level: FatigueLevel): string[] {
    const common = [
      '站起来走动 5-10 分钟',
      '做一些简单的拉伸运动',
      '远眺窗外，放松眼睛'
    ];

    switch (level) {
      case FatigueLevel.CRITICAL:
        return [
          '立即离开电脑，休息至少 15 分钟',
          '做一些深呼吸或冥想',
          '喝一杯水，吃点健康零食',
          ...common
        ];
      case FatigueLevel.HIGH:
        return [
          '休息 10-15 分钟',
          '喝杯水或咖啡',
          ...common
        ];
      case FatigueLevel.MEDIUM:
        return common;
      default:
        return ['继续保持良好的工作习惯'];
    }
  }

  /**
   * 番茄工作法检查
   */
  shouldPomodoroBreak(state: UserState): boolean {
    const pomodoroMode = this.config.get<boolean>('pomodoroMode', false);
    if (!pomodoroMode) return false;

    // 25分钟工作，5分钟休息
    return state.continuousMinutes >= 25 && state.continuousMinutes % 25 === 0;
  }
}
