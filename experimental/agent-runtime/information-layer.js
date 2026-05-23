/**
 * Information Layer - 分层信息共享机制
 *
 * 实现四个层级的信息访问控制：
 * 1. Private - 仅 Agent 自己可见
 * 2. DM - 仅两个 Agent 可见
 * 3. Channel - 频道成员可见
 * 4. Public - 所有 Agent 可见
 */

import { createModuleLogger } from "../../lib/debug-log.js";

const log = createModuleLogger("information-layer");

export class InformationLayer {
  constructor() {
    // 私有存储: agentId -> Map<key, value>
    this._privateStore = new Map();

    // DM 存储: `${agentId1}:${agentId2}` -> [messages]
    this._dmStore = new Map();

    // 频道存储: channelId -> [messages]
    this._channelStore = new Map();

    // 公共存储
    this._publicStore = new Map();

    // 频道成员管理: channelId -> Set<agentId>
    this._channelMembers = new Map();
  }

  // ───────── 私有数据层 ─────────

  setPrivateData(agentId, key, value) {
    if (!this._privateStore.has(agentId)) {
      this._privateStore.set(agentId, new Map());
    }
    this._privateStore.get(agentId).set(key, value);
    log.debug(`[${agentId}] Private data set: ${key}`);
  }

  getPrivateData(agentId, key) {
    const agentStore = this._privateStore.get(agentId);
    return agentStore ? agentStore.get(key) : undefined;
  }

  // ───────── DM 层 ─────────

  addDmMessage(agentId1, agentId2, message) {
    const dmId = this._getDmId(agentId1, agentId2);
    if (!this._dmStore.has(dmId)) {
      this._dmStore.set(dmId, []);
    }
    this._dmStore.get(dmId).push({
      ...message,
      timestamp: Date.now()
    });
    log.debug(`DM message added between ${agentId1} and ${agentId2}`);
  }

  getDmHistory(agentId1, agentId2, limit = 50) {
    const dmId = this._getDmId(agentId1, agentId2);
    const history = this._dmStore.get(dmId) || [];
    return history.slice(-limit);
  }

  // ───────── 频道层 ─────────

  addChannelMember(channelId, agentId) {
    if (!this._channelMembers.has(channelId)) {
      this._channelMembers.set(channelId, new Set());
    }
    this._channelMembers.get(channelId).add(agentId);
  }

  isChannelMember(channelId, agentId) {
    const members = this._channelMembers.get(channelId);
    return members ? members.has(agentId) : false;
  }

  addChannelMessage(channelId, message, checkMembership = true) {
    if (checkMembership && !this.isChannelMember(channelId, message.from)) {
      throw new Error(`Agent ${message.from} is not a member of channel ${channelId}`);
    }

    if (!this._channelStore.has(channelId)) {
      this._channelStore.set(channelId, []);
    }
    this._channelStore.get(channelId).push({
      ...message,
      timestamp: Date.now()
    });
    log.debug(`Channel message added to ${channelId}`);
  }

  getChannelHistory(channelId, agentId, limit = 50) {
    if (!this.isChannelMember(channelId, agentId)) {
      throw new Error(`Agent ${agentId} is not a member of channel ${channelId}`);
    }
    const history = this._channelStore.get(channelId) || [];
    return history.slice(-limit);
  }

  // ───────── 公共层 ─────────

  setPublicData(key, value) {
    this._publicStore.set(key, value);
    log.debug(`Public data set: ${key}`);
  }

  getPublicData(key) {
    return this._publicStore.get(key);
  }

  // ───────── 内部方法 ─────────

  _getDmId(agentId1, agentId2) {
    return [agentId1, agentId2].sort().join(':');
  }
}
