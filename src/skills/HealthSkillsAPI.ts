import { StateManager } from '../core/StateManager';
import { FatigueEngine } from '../core/FatigueEngine';
import { SkillsResponse, FatigueAssessment } from '../types';

/**
 * Health Skills API
 * 提供给 AI Agent 调用的接口
 */
export class HealthSkillsAPI {
  private stateManager: StateManager;
  private fatigueEngine: FatigueEngine;

  constructor(stateManager: StateManager, fatigueEngine: FatigueEngine) {
    this.stateManager = stateManager;
    this.fatigueEngine = fatigueEngine;
  }

  /**
   * 获取今日使用情况
   * AI Agent 可以调用此方法了解用户今天的编码时长
   */
  getTodayUsage(): SkillsResponse<{
    totalMinutes: number;
    codingMinutes: number;
    continuousMinutes: number;
    sessionsCount: number;
    isOnBreak: boolean;
  }> {
    try {
      const state = this.stateManager.getState();
      return {
        success: true,
        data: {
          totalMinutes: state.todayStats.totalActiveMinutes,
          codingMinutes: state.todayStats.codingMinutes,
          continuousMinutes: state.continuousMinutes,
          sessionsCount: state.todayStats.sessions.length,
          isOnBreak: state.isOnBreak
        },
        timestamp: Date.now()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      };
    }
  }

  /**
   * 判断是否应该休息
   * AI Agent 可以基于此判断是否提醒用户
   */
  shouldTakeBreak(): SkillsResponse<{
    shouldBreak: boolean;
    reason: string;
    urgency: 'low' | 'medium' | 'high' | 'critical';
  }> {
    try {
      const state = this.stateManager.getState();
      const assessment = this.fatigueEngine.assess(state);

      return {
        success: true,
        data: {
          shouldBreak: assessment.shouldRemind,
          reason: assessment.message,
          urgency: assessment.level
        },
        timestamp: Date.now()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      };
    }
  }

  /**
   * 获取疲劳评分
   * 返回 0-100 的疲劳指数
   */
  getFatigueScore(): SkillsResponse<FatigueAssessment> {
    try {
      const state = this.stateManager.getState();
      const assessment = this.fatigueEngine.assess(state);

      return {
        success: true,
        data: assessment,
        timestamp: Date.now()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      };
    }
  }

  /**
   * 获取健康建议
   * AI Agent 可以基于此生成个性化建议
   */
  getHealthSuggestions(): SkillsResponse<{
    suggestions: string[];
    priority: 'low' | 'medium' | 'high';
  }> {
    try {
      const state = this.stateManager.getState();
      const assessment = this.fatigueEngine.assess(state);

      let priority: 'low' | 'medium' | 'high' = 'low';
      if (assessment.score >= 60) priority = 'high';
      else if (assessment.score >= 40) priority = 'medium';

      return {
        success: true,
        data: {
          suggestions: assessment.suggestions,
          priority
        },
        timestamp: Date.now()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      };
    }
  }

  /**
   * 获取工作统计摘要
   * 用于 AI 对话中展示
   */
  getSummary(): SkillsResponse<string> {
    try {
      const state = this.stateManager.getState();
      const assessment = this.fatigueEngine.assess(state);

      const hours = Math.floor(state.todayStats.totalActiveMinutes / 60);
      const minutes = state.todayStats.totalActiveMinutes % 60;
      const continuousHours = Math.floor(state.continuousMinutes / 60);
      const continuousMinutes = state.continuousMinutes % 60;

      let summary = `📊 今日编码统计：\n`;
      summary += `• 总时长：${hours}小时${minutes}分钟\n`;
      summary += `• 连续工作：${continuousHours}小时${continuousMinutes}分钟\n`;
      summary += `• 疲劳指数：${assessment.score}/100 (${this.getFatigueLevelText(assessment.level)})\n`;
      summary += `• 工作状态：${state.isOnBreak ? '休息中 😊' : '工作中 💻'}`;

      return {
        success: true,
        data: summary,
        timestamp: Date.now()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      };
    }
  }

  /**
   * 记录 AI 使用行为（扩展功能）
   * 可以追踪用户使用 Copilot、ChatGPT 等 AI 工具的时间
   */
  async recordAIUsage(toolName: string, durationMinutes: number): Promise<SkillsResponse<void>> {
    try {
      const state = this.stateManager.getState();
      state.todayStats.aiUsageMinutes += durationMinutes;
      await this.stateManager.updateActivity();

      return {
        success: true,
        timestamp: Date.now()
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      };
    }
  }

  private getFatigueLevelText(level: string): string {
    const map: Record<string, string> = {
      low: '良好',
      medium: '中等',
      high: '偏高',
      critical: '严重'
    };
    return map[level] || '未知';
  }
}
