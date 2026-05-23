/**
 * 实验性多 Agent 架构 - 主入口
 *
 * 这个模块展示了如何使用：
 * 1. AgentRuntime - 独立的 Agent 运行时
 * 2. MessageBus - A2A 风格消息总线
 * 3. InformationLayer - 分层信息共享
 */

import { AgentRuntime } from './agent-runtime.js';
import { MessageBus } from './message-bus.js';
import { InformationLayer } from './information-layer.js';
import { createModuleLogger } from "../../lib/debug-log.js";

const log = createModuleLogger("agent-runtime-demo");

// 导出所有组件
export { AgentRuntime, MessageBus, InformationLayer };

/**
 * 简单的演示 - 创建两个 Agent 并让它们对话
 */
export async function runDemo() {
  log.info("=== 多 Agent 架构演示 ===");

  // 1. 创建消息总线
  const messageBus = new MessageBus();

  // 2. 创建信息层
  const infoLayer = new InformationLayer();

  // 3. 创建 Agent 1 - Alice
  const alice = new AgentRuntime({
    agentId: 'alice',
    name: 'Alice',
    description: '一个友好的助手',
    capabilities: ['greeting', 'math']
  });

  // 4. 创建 Agent 2 - Bob
  const bob = new AgentRuntime({
    agentId: 'bob',
    name: 'Bob',
    description: '一个数学专家',
    capabilities: ['math', 'analysis']
  });

  // 5. 注册 Agent 到消息总线
  messageBus.registerAgent(alice);
  messageBus.registerAgent(bob);

  // 6. 让 Agent 订阅消息
  alice.subscribe('greeting', (msg) => {
    log.info(`[Alice] 收到问候: ${JSON.stringify(msg.content)}`);
    alice.sendMessage({
      to: 'bob',
      type: 'response',
      content: { text: '你好 Bob！很高兴认识你！' },
      visibility: 'dm'
    });
  });

  bob.subscribe('response', (msg) => {
    log.info(`[Bob] 收到回复: ${JSON.stringify(msg.content)}`);
  });

  // 7. 启动 Agent
  alice.start();
  bob.start();

  // 8. 演示能力发现
  log.info("\n=== Agent 目录 ===");
  const directory = messageBus.getAgentDirectory();
  console.log(directory);

  // 9. 演示能力查找
  log.info("\n=== 查找有 'math' 能力的 Agent ===");
  const mathAgents = messageBus.discoverAgentsByCapability('math');
  console.log(mathAgents);

  // 10. 发送测试消息
  log.info("\n=== 发送消息 ===");
  alice.sendMessage({
    to: 'bob',
    type: 'greeting',
    content: { text: 'Hi Bob!' },
    visibility: 'dm'
  });

  // 11. 演示分层信息存储
  log.info("\n=== 分层信息存储演示 ===");
  infoLayer.setPrivateData('alice', 'secret', 'Alice 的秘密');
  infoLayer.setPublicData('announcement', '欢迎大家！');

  console.log("Alice 的私有数据:", infoLayer.getPrivateData('alice', 'secret'));
  console.log("公共数据:", infoLayer.getPublicData('announcement'));

  log.info("\n=== 演示完成 ===");

  return { alice, bob, messageBus, infoLayer };
}

// 只有直接运行时才执行演示
if (import.meta.url === `file://${process.argv[1]}`) {
  runDemo().catch(console.error);
}
