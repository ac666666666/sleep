import * as vscode from 'vscode';
import { StateManager } from './StateManager';
import { ActivityType } from '../types';
import { TimeConfig } from '../config/testMode';

/**
 * 时间统计模块
 * 监听 VSCode 编辑器事件，统计活跃时间
 */
export class TimeTracker {
  private stateManager: StateManager;
  private disposables: vscode.Disposable[] = [];
  private activityTimer?: NodeJS.Timeout;
  private lastActivityTime: number = Date.now();
  private readonly IDLE_THRESHOLD = TimeConfig.IDLE_THRESHOLD;
  private readonly TICK_INTERVAL = TimeConfig.TICK_INTERVAL;

  constructor(stateManager: StateManager) {
    this.stateManager = stateManager;
  }

  /**
   * 启动时间追踪
   */
  start(): void {
    // 监听文档变化
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((e) => {
        this.onActivity(ActivityType.CODING);
      })
    );

    // 监听编辑器切换
    this.disposables.push(
      vscode.window.onDidChangeActiveTextEditor((editor) => {
        if (editor) {
          this.onActivity(ActivityType.CODING);
        }
      })
    );

    // 启动定时器
    this.activityTimer = setInterval(() => {
      this.tick();
    }, this.TICK_INTERVAL);

    console.log(`TimeTracker started (interval: ${this.TICK_INTERVAL}ms)`);
  }

  /**
   * 停止时间追踪
   */
  stop(): void {
    if (this.activityTimer) {
      clearInterval(this.activityTimer);
    }
    this.disposables.forEach(d => d.dispose());
    console.log('TimeTracker stopped');
  }

  /**
   * 处理用户活动
   */
  private async onActivity(activityType: ActivityType): Promise<void> {
    this.lastActivityTime = Date.now();
    await this.stateManager.updateActivity(activityType);
    console.log('[TimeTracker] Activity detected:', activityType);
  }

  /**
   * 定时检查
   */
  private async tick(): Promise<void> {
    const now = Date.now();
    const timeSinceLastActivity = now - this.lastActivityTime;

    // 如果用户在活跃状态
    if (timeSinceLastActivity < this.IDLE_THRESHOLD) {
      await this.stateManager.incrementActiveMinutes();
      console.log(`[TimeTracker] Active tick - continuous: ${this.stateManager.getState().continuousMinutes}`);
    }
  }

  /**
   * 获取当前活跃状态
   */
  isActive(): boolean {
    const now = Date.now();
    return (now - this.lastActivityTime) < this.IDLE_THRESHOLD;
  }
}
