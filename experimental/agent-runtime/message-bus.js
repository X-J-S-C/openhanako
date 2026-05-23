/**
 * Message Bus - A2A 风格的消息总线
 *
 * 负责：
 * 1. Agent 间消息路由
 * 2. 分层可见性控制（Private/DM/Channel/Public）
 * 3. 频道订阅管理
 * 4. 消息持久化
 */

import { createModuleLogger } from "../../lib/debug-log.js";

const log = createModuleLogger("message-bus");

export class MessageBus {
  constructor() {
    // 注册的 Agent
    this._agents = new Map();

    // 订阅关系: channelId -> Set<agentId>
    this._subscriptions = new Map();

    // 消息历史
    this._messageHistory = [];

    // 频道注册表
    this._channels = new Map();
  }

  /**
   * 注册 Agent
   * @param {import('./agent-runtime.js').AgentRuntime} agent
   */
  registerAgent(agent) {
    this._agents.set(agent.agentId, agent);
    agent.setMessageBus(this);
    log.info(`Agent registered: ${agent.agentId}`);
  }

  /**
   * 取消注册 Agent
   */
  unregisterAgent(agentId) {
    this._agents.delete(agentId);
    // 同时清除所有订阅
    for (const [, subscribers] of this._subscriptions) {
      subscribers.delete(agentId);
    }
    log.info(`Agent unregistered: ${agentId}`);
  }

  /**
   * 创建频道
   */
  createChannel(channelId, config = {}) {
    this._channels.set(channelId, {
      id: channelId,
      ...config,
      createdAt: Date.now()
    });
    this._subscriptions.set(channelId, new Set());
    log.info(`Channel created: ${channelId}`);
  }

  /**
   * 订阅频道
   */
  subscribeChannel(agentId, channelId) {
    if (!this._subscriptions.has(channelId)) {
      this._subscriptions.set(channelId, new Set());
    }
    this._subscriptions.get(channelId).add(agentId);
    log.debug(`Agent ${agentId} subscribed to ${channelId}`);
  }

  /**
   * 发布消息
   * @param {import('./types.js').AgentMessage} message
   */
  publish(message) {
    log.debug(`Publishing message: ${message.type} from=${message.from} to=${message.to} visibility=${message.visibility}`);

    // 存储历史
    this._messageHistory.push(message);

    // 根据可见性路由
    switch (message.visibility) {
      case 'public':
        this._routeToAll(message);
        break;
      case 'channel':
        this._routeToChannel(message);
        break;
      case 'dm':
        this._routeToDM(message);
        break;
      case 'private':
      default:
        this._routeToSingle(message);
        break;
    }
  }

  /**
   * 获取 Agent Card 目录
   */
  getAgentDirectory() {
    const directory = [];
    for (const [, agent] of this._agents) {
      directory.push(agent.getAgentCard());
    }
    return directory;
  }

  /**
   * 发现能力匹配的 Agent
   */
  discoverAgentsByCapability(capability) {
    return this.getAgentDirectory().filter(card =>
      card.capabilities.includes(capability)
    );
  }

  // ───────── 内部路由方法 ─────────

  _routeToAll(message) {
    for (const [agentId, agent] of this._agents) {
      if (agentId !== message.from) {
        this._deliverTo(agentId, message);
      }
    }
  }

  _routeToChannel(message) {
    const subscribers = this._subscriptions.get(message.to) || new Set();
    for (const agentId of subscribers) {
      if (agentId !== message.from) {
        this._deliverTo(agentId, message);
      }
    }
  }

  _routeToDM(message) {
    // DM 消息直接投递到目标 Agent
    this._deliverTo(message.to, message);
  }

  _routeToSingle(message) {
    this._deliverTo(message.to, message);
  }

  _deliverTo(agentId, message) {
    const agent = this._agents.get(agentId);
    if (agent) {
      try {
        agent.receiveMessage(message);
      } catch (err) {
        log.warn(`Failed to deliver message to ${agentId}: ${err.message}`);
      }
    }
  }

  /**
   * 获取消息历史（用于调试）
   */
  getMessageHistory(limit = 100) {
    return this._messageHistory.slice(-limit);
  }
}
