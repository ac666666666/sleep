/**
 * 手动测试命令
 * 在 VSCode 扩展开发主机中，打开开发者工具控制台，复制粘贴以下代码执行
 */

// ============================================
// 方式 1: 通过全局 API 测试（最简单）
// ============================================

// 获取今日使用情况
(global as any).sleepSkillsAPI.getTodayUsage();

// 判断是否需要休息
(global as any).sleepSkillsAPI.shouldTakeBreak();

// 获取疲劳评分
(global as any).sleepSkillsAPI.getFatigueScore();

// 获取健康建议
(global as any).sleepSkillsAPI.getHealthSuggestions();

// 获取摘要
(global as any).sleepSkillsAPI.getSummary();

// 记录 AI 使用（异步）
// await (global as any).sleepSkillsAPI.recordAIUsage('Copilot', 10);
(global as any).sleepSkillsAPI.recordAIUsage('Copilot', 10).then(console.log);

// ============================================
// 方式 2: 完整测试场景
// ============================================

// 场景 1: 查看初始状态
console.log('=== 初始状态 ===');
console.log((global as any).sleepSkillsAPI.getSummary());

// 场景 2: 模拟工作一段时间后查看
// （需要实际使用 VSCode 编辑代码，或者等待时间追踪器自动更新）

// 场景 3: 测试所有 API
console.log('=== 完整 API 测试 ===');
const api = (global as any).sleepSkillsAPI;

console.log('1. 今日使用:', api.getTodayUsage());
console.log('2. 是否休息:', api.shouldTakeBreak());
console.log('3. 疲劳评分:', api.getFatigueScore());
console.log('4. 健康建议:', api.getHealthSuggestions());
console.log('5. 摘要:', api.getSummary());

// ============================================
// 方式 3: 压力测试（模拟长时间工作）
// ============================================

// 注意：这需要修改内部状态，仅用于测试
// 实际使用中状态由 TimeTracker 自动更新
