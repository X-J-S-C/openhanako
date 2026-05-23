# 实验性多 Agent 架构

这个模块实现了一个真正的多 Agent 系统，具有以下特性：

## 核心组件

### 1. AgentRuntime ([agent-runtime.js](./agent-runtime.js))
每个 Agent 拥有独立的运行时沙箱：
- 私有状态和记忆存储
- 独立的消息队列
- 能力注册和管理
- 只能通过消息总线与外界通信

### 2. MessageBus ([message-bus.js](./message-bus.js))
A2A (Agent-to-Agent) 风格的消息总线：
- Agent 间消息路由
- 分层可见性控制 (Private/DM/Channel/Public)
- Agent Card 能力发现
- 频道订阅管理

### 3. InformationLayer ([information-layer.js](./information-layer.js))
四层信息共享机制：
- **Private**: 仅 Agent 自己可见
- **DM**: 仅两个 Agent 可见
- **Channel**: 频道成员可见
- **Public**: 所有 Agent 可见

## 设计原则

1. **隔离性**: 每个 Agent 状态完全独立
2. **消息驱动**: Agent 间只能通过消息通信
3. **能力发现**: 通过 Agent Card 动态发现能力
4. **分层可见**: 信息按层级控制访问权限

## 快速开始

```javascript
import { AgentRuntime, MessageBus, InformationLayer, runDemo } from './index.js';

// 运行演示
runDemo();
```

## 与现有架构的区别

| 特性 | 现有架构 | 新架构 |
|------|---------|-------|
| Agent 状态 | 共享 Engine 实例 | 完全独立 Runtime |
| 通信方式 | 直接调用 + 事件 | 消息总线 |
| 信息共享 | 扁平文件系统 | 四层访问控制 |
| 能力发现 | 无 | Agent Card |

## 未来改进方向

1. 集成 Firecracker 微虚拟机实现硬件级隔离
2. 支持跨节点 Agent 通信
3. 添加持久化存储
4. 实现 Agent 生命周期管理
