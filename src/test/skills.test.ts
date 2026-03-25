/**
 * HealthSkillsAPI 测试文件
 * 运行方式：在 VSCode 扩展开发主机中通过开发者工具控制台测试
 */

import { HealthSkillsAPI } from '../skills/HealthSkillsAPI';
import { StateManager } from '../core/StateManager';
import { FatigueEngine } from '../core/FatigueEngine';
import { DataStore } from '../storage/DataStore';

/**
 * 测试辅助函数：模拟用户活动
 */
export async function simulateActivity(
  stateManager: StateManager,
  codingMinutes: number,
  continuousMinutes: number
) {
  const state = stateManager.getState();
  state.todayStats.codingMinutes = codingMinutes;
  state.todayStats.totalActiveMinutes = codingMinutes;
  state.continuousMinutes = continuousMinutes;
  await stateManager.updateActivity();
}

/**
 * 测试套件
 */
export async function runSkillsTests(
  skillsAPI: HealthSkillsAPI,
  stateManager: StateManager
) {
  console.log('\n=== 🧪 Skills API 测试开始 ===\n');

  // 测试 1: 获取今日使用情况
  console.log('📊 测试 1: getTodayUsage()');
  const usageResult = skillsAPI.getTodayUsage();
  console.log('结果:', JSON.stringify(usageResult, null, 2));
  console.assert(usageResult.success === true, '应该返回成功');
  console.log('✅ 测试通过\n');

  // 测试 2: 模拟短时间工作（不需要休息）
  console.log('📊 测试 2: shouldTakeBreak() - 短时间工作');
  await simulateActivity(stateManager, 30, 30);
  const breakResult1 = skillsAPI.shouldTakeBreak();
  console.log('结果:', JSON.stringify(breakResult1, null, 2));
  console.assert(breakResult1.success === true, '应该返回成功');
  console.log('✅ 测试通过\n');

  // 测试 3: 模拟长时间工作（需要休息）
  console.log('📊 测试 3: shouldTakeBreak() - 长时间工作');
  await simulateActivity(stateManager, 120, 120);
  const breakResult2 = skillsAPI.shouldTakeBreak();
  console.log('结果:', JSON.stringify(breakResult2, null, 2));
  console.assert(breakResult2.success === true, '应该返回成功');
  console.assert(breakResult2.data?.shouldBreak === true, '应该建议休息');
  console.log('✅ 测试通过\n');

  // 测试 4: 获取疲劳评分
  console.log('📊 测试 4: getFatigueScore()');
  const fatigueResult = skillsAPI.getFatigueScore();
  console.log('结果:', JSON.stringify(fatigueResult, null, 2));
  console.assert(fatigueResult.success === true, '应该返回成功');
  console.assert(fatigueResult.data?.score !== undefined, '应该有疲劳分数');
  console.log('✅ 测试通过\n');

  // 测试 5: 获取健康建议
  console.log('📊 测试 5: getHealthSuggestions()');
  const suggestionsResult = skillsAPI.getHealthSuggestions();
  console.log('结果:', JSON.stringify(suggestionsResult, null, 2));
  console.assert(suggestionsResult.success === true, '应该返回成功');
  console.assert(Array.isArray(suggestionsResult.data?.suggestions), '应该返回建议数组');
  console.log('✅ 测试通过\n');

  // 测试 6: 获取摘要
  console.log('📊 测试 6: getSummary()');
  const summaryResult = skillsAPI.getSummary();
  console.log('结果:', summaryResult);
  console.assert(summaryResult.success === true, '应该返回成功');
  console.assert(typeof summaryResult.data === 'string', '应该返回字符串');
  console.log('✅ 测试通过\n');

  // 测试 7: 记录 AI 使用
  console.log('📊 测试 7: recordAIUsage()');
  const aiUsageResult = await skillsAPI.recordAIUsage('Copilot', 15);
  console.log('结果:', JSON.stringify(aiUsageResult, null, 2));
  console.assert(aiUsageResult.success === true, '应该返回成功');
  console.log('✅ 测试通过\n');

  console.log('=== ✅ 所有测试完成 ===\n');
}
