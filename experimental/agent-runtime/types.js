/**
 * @typedef {Object} AgentCard
 * @property {string} agentId - Agent 唯一标识
 * @property {string} name - Agent 名称
 * @property {string} description - Agent 描述
 * @property {string[]} capabilities - Agent 能力列表
 * @property {Object} metadata - 其他元数据
 */

/**
 * @typedef {Object} AgentMessage
 * @property {string} id - 消息 ID
 * @property {string} from - 发送者 Agent ID
 * @property {string} to - 接收者 Agent ID 或 频道 ID
 * @property {string} type - 消息类型
 * @property {Object} content - 消息内容
 * @property {number} timestamp - 时间戳
 * @property {'private'|'dm'|'channel'|'public'} visibility - 可见性级别
 */

/**
 * @typedef {Object} AgentRuntimeConfig
 * @property {string} agentId
 * @property {string} name
 * @property {string} [description]
 * @property {string[]} [capabilities]
 */

export {};
