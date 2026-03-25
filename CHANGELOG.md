# Change Log

## [1.0.0] - 2026-03-25

### 🎉 首次发布

#### ✨ 新功能
- **智能时间追踪**: 自动监听编辑器活动，精确统计编码时长
- **疲劳检测引擎**: 基于多维度数据评估疲劳程度（0-100分）
- **智能提醒系统**: 多级提醒（信息/警告/严重），防重复提醒
- **可视化仪表盘**: 实时展示编码统计和健康指标
- **AI Skills API**: 提供标准化接口供 AI Agent 调用
- **番茄工作法**: 支持 25分钟工作 / 5分钟休息模式

#### 🔧 配置选项
- `sleepSkills.reminderInterval`: 连续工作提醒间隔（默认30分钟）
- `sleepSkills.strongReminderInterval`: 强提醒间隔（默认60分钟）
- `sleepSkills.dailyLimit`: 每日建议编码时长上限（默认240分钟）
- `sleepSkills.pomodoroMode`: 启用番茄工作法模式

#### 📊 疲劳评估算法
- 连续工作时间（权重 40%）
- 今日总工作时间（权重 30%）
- 休息频率（权重 20%）
- 工作时间段（权重 10%）

#### 🎯 核心命令
- `Sleep Skills: Show Health Dashboard` - 显示健康仪表盘
- `Sleep Skills: Take a Break` - 手动开始休息
- `Sleep Skills: Reset Today's Stats` - 重置今日统计

#### 🔌 API 接口
- `getTodayUsage()` - 获取今日使用情况
- `shouldTakeBreak()` - 判断是否应该休息
- `getFatigueScore()` - 获取疲劳评分
- `getHealthSuggestions()` - 获取健康建议
- `getSummary()` - 获取统计摘要
- `recordAIUsage()` - 记录 AI 工具使用

#### 💡 特色功能
- 自动检测空闲时间（5分钟无活动视为空闲）
- 深夜工作增加疲劳权重
- 数据持久化，重启后保留统计
- 状态栏实时显示编码时长和疲劳等级
- 个性化健康建议

---

**让编码更健康！** 💪