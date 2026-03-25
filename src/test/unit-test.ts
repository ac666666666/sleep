/**
 * Skills API 单元测试
 * 不依赖 VSCode 环境的纯逻辑测试
 */

import { HealthSkillsAPI } from '../skills/HealthSkillsAPI';
import { StateManager } from '../core/StateManager';
import { FatigueEngine } from '../core/FatigueEngine';
import { UserState, ActivityType } from '../types';

// 模拟 DataStore
class MockDataStore {
  private state: UserState | null = null;

  async getUserState(): Promise<UserState | null> {
    return this.state;
  }

  async saveUserState(state: UserState): Promise<void> {
    this.state = state;
  }

  createTodayStats() {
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

  createSession(activityType: ActivityType) {
    return {
      id: `session_${Date.now()}`,
      startTime: Date.now(),
      activeMinutes: 0,
      activityType
    };
  }

  shouldResetDaily(state: UserState | null): boolean {
    if (!state) return true;
    const today = new Date().toISOString().split('T')[0];
    return state.todayStats.date !== today;
  }
}

// 测试辅助函数
function createMockState(codingMinutes: number, continuousMinutes: number): UserState {
  const today = new Date().toISOString().split('T')[0];
  return {
    lastActivityTime: Date.now(),
    continuousMinutes,
    todayStats: {
      date: today,
      totalActiveMinutes: codingMinutes,
      codingMinutes,
      aiUsageMinutes: 0,
      breakMinutes: 0,
      sessions: [],
      fatigueScore: 0,
      remindersShown: 0
    },
    isOnBreak: false
  };
}

// 运行测试
async function runTests() {
  console.log('\n🧪 ===== Skills API 单元测试 =====\n');

  const mockStore = new MockDataStore();
  const stateManager = new StateManager(mockStore as any);
  const fatigueEngine = new FatigueEngine();
  const skillsAPI = new HealthSkillsAPI(stateManager, fatigueEngine);

  let passedTests = 0;
  let totalTests = 0;

  // 测试 1: 初始状态
  totalTests++;
  console.log('📝 测试 1: 初始状态 - getTodayUsage()');
  try {
    await stateManager.initialize();
    const result = skillsAPI.getTodayUsage();
    
    if (result.success && result.data) {
      console.log('✅ 成功返回数据');
      console.log('   数据:', JSON.stringify(result.data, null, 2));
      passedTests++;
    } else {
      console.log('❌ 失败: 未返回成功状态');
    }
  } catch (error) {
    console.log('❌ 异常:', error);
  }
  console.log();

  // 测试 2: 短时间工作（30分钟）
  totalTests++;
  console.log('📝 测试 2: 短时间工作 - shouldTakeBreak()');
  try {
    const state = createMockState(30, 30);
    await mockStore.saveUserState(state);
    
    const result = skillsAPI.shouldTakeBreak();
    
    if (result.success && result.data) {
      console.log('✅ 成功返回数据');
      console.log('   应该休息:', result.data.shouldBreak);
      console.log('   紧急程度:', result.data.urgency);
      console.log('   原因:', result.data.reason);
      
      if (result.data.shouldBreak === false) {
        console.log('✅ 逻辑正确: 30分钟不需要休息');
        passedTests++;
      } else {
        console.log('⚠️  逻辑可能有问题: 30分钟就建议休息');
      }
    } else {
      console.log('❌ 失败: 未返回成功状态');
    }
  } catch (error) {
    console.log('❌ 异常:', error);
  }
  console.log();

  // 测试 3: 长时间工作（120分钟）
  totalTests++;
  console.log('📝 测试 3: 长时间工作 - shouldTakeBreak()');
  try {
    const state = createMockState(120, 120);
    await mockStore.saveUserState(state);
    
    const result = skillsAPI.shouldTakeBreak();
    
    if (result.success && result.data) {
      console.log('✅ 成功返回数据');
      console.log('   应该休息:', result.data.shouldBreak);
      console.log('   紧急程度:', result.data.urgency);
      console.log('   原因:', result.data.reason);
      
      if (result.data.shouldBreak === true) {
        console.log('✅ 逻辑正确: 120分钟应该休息');
        passedTests++;
      } else {
        console.log('⚠️  逻辑可能有问题: 120分钟不建议休息');
      }
    } else {
      console.log('❌ 失败: 未返回成功状态');
    }
  } catch (error) {
    console.log('❌ 异常:', error);
  }
  console.log();

  // 测试 4: 疲劳评分
  totalTests++;
  console.log('📝 测试 4: 疲劳评分 - getFatigueScore()');
  try {
    const state = createMockState(90, 90);
    await mockStore.saveUserState(state);
    
    const result = skillsAPI.getFatigueScore();
    
    if (result.success && result.data) {
      console.log('✅ 成功返回数据');
      console.log('   疲劳分数:', result.data.score);
      console.log('   疲劳等级:', result.data.level);
      console.log('   提醒消息:', result.data.message);
      console.log('   建议数量:', result.data.suggestions.length);
      
      if (result.data.score >= 0 && result.data.score <= 100) {
        console.log('✅ 分数范围正确 (0-100)');
        passedTests++;
      } else {
        console.log('❌ 分数范围错误:', result.data.score);
      }
    } else {
      console.log('❌ 失败: 未返回成功状态');
    }
  } catch (error) {
    console.log('❌ 异常:', error);
  }
  console.log();

  // 测试 5: 健康建议
  totalTests++;
  console.log('📝 测试 5: 健康建议 - getHealthSuggestions()');
  try {
    const result = skillsAPI.getHealthSuggestions();
    
    if (result.success && result.data) {
      console.log('✅ 成功返回数据');
      console.log('   优先级:', result.data.priority);
      console.log('   建议列表:');
      result.data.suggestions.forEach((s, i) => {
        console.log(`     ${i + 1}. ${s}`);
      });
      
      if (Array.isArray(result.data.suggestions)) {
        console.log('✅ 建议格式正确');
        passedTests++;
      } else {
        console.log('❌ 建议格式错误');
      }
    } else {
      console.log('❌ 失败: 未返回成功状态');
    }
  } catch (error) {
    console.log('❌ 异常:', error);
  }
  console.log();

  // 测试 6: 摘要信息
  totalTests++;
  console.log('📝 测试 6: 摘要信息 - getSummary()');
  try {
    const result = skillsAPI.getSummary();
    
    if (result.success && result.data) {
      console.log('✅ 成功返回数据');
      console.log('摘要内容:');
      console.log(result.data);
      
      if (typeof result.data === 'string' && result.data.includes('📊')) {
        console.log('✅ 摘要格式正确');
        passedTests++;
      } else {
        console.log('⚠️  摘要格式可能有问题');
      }
    } else {
      console.log('❌ 失败: 未返回成功状态');
    }
  } catch (error) {
    console.log('❌ 异常:', error);
  }
  console.log();

  // 测试 7: AI 使用记录
  totalTests++;
  console.log('📝 测试 7: AI 使用记录 - recordAIUsage()');
  try {
    const beforeUsage = skillsAPI.getTodayUsage();
    const beforeAI = beforeUsage.data?.totalMinutes || 0;
    
    const result = await skillsAPI.recordAIUsage('Copilot', 15);
    
    if (result.success) {
      console.log('✅ 成功记录 AI 使用');
      
      const afterUsage = skillsAPI.getTodayUsage();
      console.log('   记录前总时长:', beforeAI);
      console.log('   记录后总时长:', afterUsage.data?.totalMinutes);
      passedTests++;
    } else {
      console.log('❌ 失败:', result.error);
    }
  } catch (error) {
    console.log('❌ 异常:', error);
  }
  console.log();

  // 测试总结
  console.log('='.repeat(50));
  console.log(`📊 测试结果: ${passedTests}/${totalTests} 通过`);
  console.log('='.repeat(50));
  
  if (passedTests === totalTests) {
    console.log('🎉 所有测试通过！Skills API 工作正常！');
  } else {
    console.log(`⚠️  有 ${totalTests - passedTests} 个测试未通过，请检查`);
  }
  console.log();
}

// 执行测试
runTests().catch(console.error);
