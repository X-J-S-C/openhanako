/**
 * Agent Runtime - Agent 独立运行时容器
 *
 * 核心设计原则：
 * 1. 每个 Agent 有独立的运行时沙箱
 * 2. 状态完全隔离
 * 3. 只能通过消息总线与外界通信
 * 4. 能力按需授权
 */

import { createModuleLogger } from "../../lib/debug-log.js";
import crypto from "crypto";

const log = createModuleLogger("agent-runtime");

export class AgentRuntime {
  /**
   * @param {import('./types.js').AgentRuntimeConfig} config
   */
  constructor(config) {
    this._config = config;
    this._agentId = config.agentId;
    this._name = config.name;

    // 独立状态存储
    this._privateState = new Map();
    this._privateMemory = [];

    // 消息队列
    this._inbox = [];
    this._outbox = [];

    // 消息总线连接（稍后注入）
    this._messageBus = null;

    // 能力注册
    this._capabilities = new Map(config.capabilities || []);

    // 订阅者
    this._messageHandlers = new Map();

    // 运行状态
    this._isRunning = false;

    log.debug(`AgentRuntime created: ${this._agentId}`);
  }

  get agentId() { return this._agentId; }
  get name() { return this._name; }

  /**
   * 获取 Agent Card（能力发现用）
   * @returns {import('./types.js').AgentCard}
   */
  getAgentCard() {
    return {
      agentId: this._agentId,
      name: this._name,
      description: this._config.description || "",
      capabilities: Array.from(this._capabilities.keys()),
      metadata: {}
    };
  }

  /**
   * 注入消息总线
   * @param {import('./message-bus.js').MessageBus} messageBus
   */
  setMessageBus(messageBus) {
    this._messageBus = messageBus;
  }

  /**
   * 注册能力
   * @param {string} capability
   * @param {Function} handler
   */
  registerCapability(capability, handler) {
    this._capabilities.set(capability, handler);
    log.debug(`[${this._agentId}] Capability registered: ${capability}`);
  }

  /**
   * 订阅消息
   * @param {string} messageType
   * @param {Function} handler
   */
  subscribe(messageType, handler) {
    if (!this._messageHandlers.has(messageType)) {
      this._messageHandlers.set(messageType, []);
    }
    this._messageHandlers.get(messageType).push(handler);
  }

  /**
   * 发送消息到消息总线
   * @param {Object} params
   * @param {string} params.to
   * @param {string} params.type
   * @param {Object} params.content
   * @param {'private'|'dm'|'channel'|'public'} [params.visibility='private']
   */
  sendMessage({ to, type, content, visibility = 'private' }) {
    if (!this._messageBus) {
      throw new Error(`[${this._agentId}] MessageBus not connected`);
    }

    const message = {
      id: this._generateId(),
      from: this._agentId,
      to,
      type,
      content,
      timestamp: Date.now(),
      visibility
    };

    log.debug(`[${this._agentId}] Sending message: ${type} -> ${to}`);
    this._outbox.push(message);
    this._messageBus.publish(message);
  }

  /**
   * 接收消息（由消息总线调用）
   * @param {import('./types.js').AgentMessage} message
   */
  receiveMessage(message) {
    this._inbox.push(message);
    this._dispatchMessage(message);
  }

  /**
   * 启动运行时
   */
  start() {
    if (this._isRunning) return;
    this._isRunning = true;
    log.info(`[${this._agentId}] Runtime started`);
  }

  /**
   * 停止运行时
   */
  stop() {
    this._isRunning = false;
    log.info(`[${this._agentId}] Runtime stopped`);
  }

  /**
   * 私有状态操作（仅限本 Agent 访问
   */
  getPrivateState(key) {
    return this._privateState.get(key);
  }

  setPrivateState(key, value) {
    this._privateState.set(key, value);
  }

  /**
   * 私有记忆存储
   */
  addPrivateMemory(memory) {
    this._privateMemory.push({
      ...memory,
      timestamp: Date.now()
    });
  }

  // ───────── 内部方法 ─────────

  _generateId() {
    return crypto.randomUUID();
  }

  _dispatchMessage(message) {
    const handlers = this._messageHandlers.get(message.type) || [];
    for (const handler of handlers) {
      try {
        handler(message);
      } catch (err) {
        log.warn(`[${this._agentId}] Handler error: ${err.message}`);
      }
    }

    // 也可以调用默认处理
    if (this._onMessage) {
      try {
        this._onMessage(message);
      } catch (err) {
        log.warn(`[${this._agentId}] Default handler error: ${err.message}`);
      }
    }
  }

  /**
   * 可重写的消息处理
   * @param {import('./types.js').AgentMessage} message
   */
  _onMessage(message) {
    // 默认实现，子类可覆盖
  }
}
