/**
 * 测试模式配置
 * 用于快速测试，将时间单位从分钟改为秒
 */

export const TEST_MODE = false; // 改为 false 恢复正常模式

export const TimeConfig = {
  // 时间追踪间隔
  TICK_INTERVAL: TEST_MODE ? 1 * 1000 : 60 * 1000, // 测试: 1秒, 正常: 60秒
  
  // 空闲阈值
  IDLE_THRESHOLD: TEST_MODE ? 5 * 1000 : 5 * 60 * 1000, // 测试: 5秒, 正常: 5分钟
  
  // 提醒检查间隔
  CHECK_INTERVAL: TEST_MODE ? 1 * 1000 : 60 * 1000, // 测试: 1秒, 正常: 60秒
  
  // 提醒冷却时间
  REMINDER_COOLDOWN: TEST_MODE ? 10 * 1000 : 10 * 60 * 1000, // 测试: 10秒, 正常: 10分钟
  
  // 状态栏更新间隔
  STATUS_BAR_UPDATE: TEST_MODE ? 1 * 1000 : 5 * 1000, // 测试: 1秒, 正常: 5秒
};

// 配置说明
export const ConfigDescription = TEST_MODE 
  ? `
🧪 测试模式已启用
- 时间单位: 秒 (而非分钟)
- 更新间隔: 1秒
- 提醒间隔: 10秒 (配置中的分钟数会被视为秒)
- 空闲阈值: 5秒

示例: 配置 reminderInterval=10 表示 10秒后提醒
`
  : `
✅ 正常模式
- 时间单位: 分钟
- 更新间隔: 60秒
- 提醒间隔: 10分钟
- 空闲阈值: 5分钟
`;

console.log(ConfigDescription);
