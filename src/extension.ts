import * as vscode from 'vscode';
import { DataStore } from './storage/DataStore';
import { StateManager } from './core/StateManager';
import { TimeTracker } from './core/TimeTracker';
import { FatigueEngine } from './core/FatigueEngine';
import { NotificationScheduler } from './core/NotificationScheduler';
import { HealthSkillsAPI } from './skills/HealthSkillsAPI';
import { DashboardPanel } from './ui/DashboardPanel';
import { TimeConfig, TEST_MODE } from './config/testMode';

/**
 * Sleep Skills 插件入口
 */
export async function activate(context: vscode.ExtensionContext) {
  console.log('Sleep Skills is now active!');

  // 初始化核心模块
  const dataStore = new DataStore(context);
  const stateManager = new StateManager(dataStore);
  await stateManager.initialize();

  const fatigueEngine = new FatigueEngine();
  const timeTracker = new TimeTracker(stateManager);
  const notificationScheduler = new NotificationScheduler(fatigueEngine, stateManager);

  // 初始化 Skills API
  const skillsAPI = new HealthSkillsAPI(stateManager, fatigueEngine);

  // 将 API 暴露到全局，供其他扩展或 AI Agent 调用
  (global as any).sleepSkillsAPI = skillsAPI;

  // 启动时间追踪和提醒调度
  timeTracker.start();
  notificationScheduler.start();

  // 注册命令：显示仪表盘
  context.subscriptions.push(
    vscode.commands.registerCommand('sleepSkills.showDashboard', () => {
      DashboardPanel.show(context.extensionUri, stateManager, fatigueEngine);
    })
  );

  // 注册命令：手动休息
  context.subscriptions.push(
    vscode.commands.registerCommand('sleepSkills.takeBreak', async () => {
      await notificationScheduler.triggerBreak();
    })
  );

  // 注册命令：重置今日统计
  context.subscriptions.push(
    vscode.commands.registerCommand('sleepSkills.resetToday', async () => {
      const confirm = await vscode.window.showWarningMessage(
        '确定要重置今日统计数据吗？',
        '确定',
        '取消'
      );
      if (confirm === '确定') {
        await stateManager.resetToday();
        vscode.window.showInformationMessage('✅ 今日统计已重置');
      }
    })
  );

  // 状态栏显示
  const statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  statusBarItem.command = 'sleepSkills.showDashboard';
  context.subscriptions.push(statusBarItem);

  // 定时更新状态栏
  const updateStatusBar = () => {
    const state = stateManager.getState();
    const assessment = fatigueEngine.assess(state);
    const hours = Math.floor(state.todayStats.totalActiveMinutes / 60);
    const minutes = state.todayStats.totalActiveMinutes % 60;

    let icon = '💻';
    if (state.isOnBreak) icon = '😊';
    else if (assessment.level === 'critical') icon = '⚠️';
    else if (assessment.level === 'high') icon = '⏰';

    statusBarItem.text = `${icon} ${hours}h${minutes}m`;
    statusBarItem.tooltip = `Sleep Skills\n今日编码: ${hours}小时${minutes}分钟\n疲劳指数: ${assessment.score}/100`;
    statusBarItem.show();
  };

  updateStatusBar();
  const statusBarTimer = setInterval(updateStatusBar, TimeConfig.STATUS_BAR_UPDATE);

  // 清理
  context.subscriptions.push({
    dispose: () => {
      timeTracker.stop();
      notificationScheduler.stop();
      clearInterval(statusBarTimer);
    }
  });

  // 欢迎消息
  vscode.window.showInformationMessage(
    '😴 Sleep Skills 已启动！我会帮你关注健康编码习惯~',
    '查看仪表盘'
  ).then(result => {
    if (result === '查看仪表盘') {
      vscode.commands.executeCommand('sleepSkills.showDashboard');
    }
  });

  // 示例：演示如何在对话中使用 Skills API
  console.log('=== Sleep Skills API 使用示例 ===');
  console.log('getTodayUsage:', skillsAPI.getTodayUsage());
  console.log('shouldTakeBreak:', skillsAPI.shouldTakeBreak());
  console.log('getFatigueScore:', skillsAPI.getFatigueScore());
  console.log('getSummary:', skillsAPI.getSummary());
}

export function deactivate() {
  console.log('Sleep Skills is now deactivated');
}
