import * as vscode from 'vscode';
import { StateManager } from '../core/StateManager';
import { FatigueEngine } from '../core/FatigueEngine';

/**
 * 健康仪表盘 Webview 面板
 */
export class DashboardPanel {
  public static currentPanel: DashboardPanel | undefined;
  private readonly panel: vscode.WebviewPanel;
  private stateManager: StateManager;
  private fatigueEngine: FatigueEngine;
  private updateInterval?: NodeJS.Timeout;

  private constructor(
    panel: vscode.WebviewPanel,
    stateManager: StateManager,
    fatigueEngine: FatigueEngine
  ) {
    this.panel = panel;
    this.stateManager = stateManager;
    this.fatigueEngine = fatigueEngine;

    this.panel.webview.html = this.getHtmlContent();

    // 定时更新
    this.updateInterval = setInterval(() => {
      this.update();
    }, 5000);

    this.panel.onDidDispose(() => {
      if (this.updateInterval) {
        clearInterval(this.updateInterval);
      }
      DashboardPanel.currentPanel = undefined;
    });
  }

  public static show(
    extensionUri: vscode.Uri,
    stateManager: StateManager,
    fatigueEngine: FatigueEngine
  ): void {
    if (DashboardPanel.currentPanel) {
      DashboardPanel.currentPanel.panel.reveal();
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      'sleepSkillsDashboard',
      'Sleep Skills Dashboard',
      vscode.ViewColumn.Two,
      {
        enableScripts: true
      }
    );

    DashboardPanel.currentPanel = new DashboardPanel(panel, stateManager, fatigueEngine);
  }

  private update(): void {
    const state = this.stateManager.getState();
    const assessment = this.fatigueEngine.assess(state);

    this.panel.webview.postMessage({
      type: 'update',
      data: {
        totalMinutes: state.todayStats.totalActiveMinutes,
        continuousMinutes: state.continuousMinutes,
        fatigueScore: assessment.score,
        fatigueLevel: assessment.level,
        isOnBreak: state.isOnBreak,
        sessionsCount: state.todayStats.sessions.length,
        remindersShown: state.todayStats.remindersShown
      }
    });
  }

  private getHtmlContent(): string {
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sleep Skills Dashboard</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            padding: 20px;
            background: #1e1e1e;
            color: #cccccc;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
        }
        h1 {
            font-size: 28px;
            margin-bottom: 30px;
            color: #ffffff;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .stat-card {
            background: #252526;
            border: 1px solid #3e3e42;
            border-radius: 8px;
            padding: 20px;
            transition: transform 0.2s;
        }
        .stat-card:hover {
            transform: translateY(-2px);
            border-color: #007acc;
        }
        .stat-label {
            font-size: 14px;
            color: #858585;
            margin-bottom: 8px;
        }
        .stat-value {
            font-size: 32px;
            font-weight: bold;
            color: #ffffff;
        }
        .stat-unit {
            font-size: 16px;
            color: #858585;
            margin-left: 4px;
        }
        .fatigue-section {
            background: #252526;
            border: 1px solid #3e3e42;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
        }
        .fatigue-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }
        .fatigue-title {
            font-size: 18px;
            font-weight: bold;
        }
        .fatigue-badge {
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: bold;
        }
        .badge-low { background: #4caf50; color: white; }
        .badge-medium { background: #ff9800; color: white; }
        .badge-high { background: #f44336; color: white; }
        .badge-critical { background: #d32f2f; color: white; animation: pulse 1.5s infinite; }
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.6; }
        }
        .progress-bar {
            width: 100%;
            height: 24px;
            background: #3e3e42;
            border-radius: 12px;
            overflow: hidden;
            position: relative;
        }
        .progress-fill {
            height: 100%;
            transition: width 0.5s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            font-weight: bold;
            color: white;
        }
        .progress-low { background: linear-gradient(90deg, #4caf50, #66bb6a); }
        .progress-medium { background: linear-gradient(90deg, #ff9800, #ffa726); }
        .progress-high { background: linear-gradient(90deg, #f44336, #ef5350); }
        .progress-critical { background: linear-gradient(90deg, #d32f2f, #e53935); }
        .status-indicator {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 14px;
            font-weight: 500;
        }
        .status-working {
            background: #007acc;
            color: white;
        }
        .status-break {
            background: #4caf50;
            color: white;
        }
        .pulse-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: white;
            animation: pulse-dot 2s infinite;
        }
        @keyframes pulse-dot {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.5; transform: scale(0.8); }
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>😴 Sleep Skills - 健康仪表盘</h1>
        
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-label">今日编码时长</div>
                <div class="stat-value" id="totalTime">0<span class="stat-unit">分钟</span></div>
            </div>
            <div class="stat-card">
                <div class="stat-label">连续工作时间</div>
                <div class="stat-value" id="continuousTime">0<span class="stat-unit">分钟</span></div>
            </div>
            <div class="stat-card">
                <div class="stat-label">工作会话</div>
                <div class="stat-value" id="sessions">0<span class="stat-unit">次</span></div>
            </div>
            <div class="stat-card">
                <div class="stat-label">健康提醒</div>
                <div class="stat-value" id="reminders">0<span class="stat-unit">次</span></div>
            </div>
        </div>

        <div class="fatigue-section">
            <div class="fatigue-header">
                <div class="fatigue-title">疲劳指数</div>
                <span class="fatigue-badge" id="fatigueBadge">良好</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" id="fatigueProgress" style="width: 0%">0%</div>
            </div>
        </div>

        <div class="fatigue-section">
            <div class="fatigue-header">
                <div class="fatigue-title">当前状态</div>
                <span class="status-indicator" id="statusIndicator">
                    <span class="pulse-dot"></span>
                    <span id="statusText">工作中</span>
                </span>
            </div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();

        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'update') {
                updateDashboard(message.data);
            }
        });

        function updateDashboard(data) {
            // 更新统计数据
            document.getElementById('totalTime').innerHTML = 
                data.totalMinutes + '<span class="stat-unit">分钟</span>';
            document.getElementById('continuousTime').innerHTML = 
                data.continuousMinutes + '<span class="stat-unit">分钟</span>';
            document.getElementById('sessions').innerHTML = 
                data.sessionsCount + '<span class="stat-unit">次</span>';
            document.getElementById('reminders').innerHTML = 
                data.remindersShown + '<span class="stat-unit">次</span>';

            // 更新疲劳指数
            const score = data.fatigueScore;
            const level = data.fatigueLevel;
            const progress = document.getElementById('fatigueProgress');
            const badge = document.getElementById('fatigueBadge');

            progress.style.width = score + '%';
            progress.textContent = score + '%';
            progress.className = 'progress-fill progress-' + level;

            const levelText = {
                'low': '良好',
                'medium': '中等',
                'high': '偏高',
                'critical': '严重'
            };
            badge.textContent = levelText[level] || '未知';
            badge.className = 'fatigue-badge badge-' + level;

            // 更新状态
            const statusIndicator = document.getElementById('statusIndicator');
            const statusText = document.getElementById('statusText');
            if (data.isOnBreak) {
                statusIndicator.className = 'status-indicator status-break';
                statusText.textContent = '休息中 😊';
            } else {
                statusIndicator.className = 'status-indicator status-working';
                statusText.textContent = '工作中 💻';
            }
        }
    </script>
</body>
</html>`;
  }
}
