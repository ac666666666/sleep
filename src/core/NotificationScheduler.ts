import * as vscode from 'vscode';
import { FatigueEngine } from './FatigueEngine';
import { StateManager } from './StateManager';
import { ReminderType } from '../types';
import { TimeConfig } from '../config/testMode';

/**
 * 提醒调度器
 * 负责定时检查并显示提醒
 */
export class NotificationScheduler {
  private fatigueEngine: FatigueEngine;
  private stateManager: StateManager;
  private checkTimer?: NodeJS.Timeout;
  private readonly CHECK_INTERVAL = TimeConfig.CHECK_INTERVAL;

  constructor(fatigueEngine: FatigueEngine, stateManager: StateManager) {
    this.fatigueEngine = fatigueEngine;
    this.stateManager = stateManager;
  }

  /**
   * 启动调度器
   */
  start(): void {
    this.checkTimer = setInterval(() => {
      this.check();
    }, this.CHECK_INTERVAL);

    console.log(`NotificationScheduler started (interval: ${this.CHECK_INTERVAL}ms)`);
  }

  /**
   * 停止调度器
   */
  stop(): void {
    if (this.checkTimer) {
      clearInterval(this.checkTimer);
    }
    console.log('NotificationScheduler stopped');
  }

  /**
   * 检查是否需要提醒
   */
  private async check(): Promise<void> {
    const state = this.stateManager.getState();
    const assessment = this.fatigueEngine.assess(state);

    // 更新疲劳评分
    await this.stateManager.updateFatigueScore(assessment.score);

    console.log(`[NotificationScheduler] Check - continuous: ${state.continuousMinutes}, score: ${assessment.score}, shouldRemind: ${assessment.shouldRemind}`);

    // 检查番茄工作法
    if (this.fatigueEngine.shouldPomodoroBreak(state)) {
      console.log('[NotificationScheduler] Pomodoro break triggered');
      await this.showPomodoroReminder();
      return;
    }

    // 显示常规提醒
    if (assessment.shouldRemind) {
      console.log('[NotificationScheduler] Regular reminder triggered');
      await this.showReminder(assessment.reminderType, assessment.message, assessment.suggestions);
    }
  }

  /**
   * 显示提醒
   */
  private async showReminder(
    type: ReminderType,
    message: string,
    suggestions: string[]
  ): Promise<void> {
    console.log(`[NotificationScheduler] Showing reminder: ${message}`);
    
    const actions = ['休息一下', '再坚持会儿', '查看详情'];

    let result: string | undefined;

    switch (type) {
      case ReminderType.CRITICAL:
        result = await vscode.window.showErrorMessage(message, ...actions);
        break;
      case ReminderType.WARNING:
        result = await vscode.window.showWarningMessage(message, ...actions);
        break;
      default:
        result = await vscode.window.showInformationMessage(message, ...actions);
    }

    console.log(`[NotificationScheduler] User response: ${result}`);

    // 记录提醒
    await this.stateManager.recordReminder();

    // 处理用户响应
    if (result === '休息一下') {
      await this.handleTakeBreak(suggestions);
    } else if (result === '查看详情') {
      await vscode.commands.executeCommand('sleepSkills.showDashboard');
    }
  }

  /**
   * 显示番茄工作法提醒
   */
  private async showPomodoroReminder(): Promise<void> {
    const message = '🍅 番茄时钟：25分钟工作时间到！休息5分钟吧~';
    const result = await vscode.window.showInformationMessage(
      message,
      '开始休息',
      '继续工作'
    );

    if (result === '开始休息') {
      await this.handleTakeBreak(['休息 5 分钟', '站起来走走', '喝杯水']);
    }
  }

  /**
   * 处理休息
   */
  private async handleTakeBreak(suggestions: string[]): Promise<void> {
    await this.stateManager.startBreak();

    // 显示休息建议
    const suggestionText = suggestions.join('\n• ');
    vscode.window.showInformationMessage(
      `😊 很好！建议：\n• ${suggestionText}`,
      '完成休息'
    ).then(async (result) => {
      if (result === '完成休息') {
        await this.stateManager.endBreak();
        vscode.window.showInformationMessage('✨ 欢迎回来！继续加油！');
      }
    });
  }

  /**
   * 手动触发休息
   */
  async triggerBreak(): Promise<void> {
    const state = this.stateManager.getState();
    const assessment = this.fatigueEngine.assess(state);
    await this.handleTakeBreak(assessment.suggestions);
  }
}
