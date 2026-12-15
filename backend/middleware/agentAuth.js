const crypto = require('crypto');
const Agent = require('../models/Agent');

/**
 * Hashes an agent API key using SHA-256 so raw keys are never stored in MongoDB.
 */
const hashApiKey = (rawKey) => {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
};

/**
 * Authenticates external agent requests via x-api-key or Bearer token
 * and enforces read/write permission levels.
 */
const agentProtect = (requiredPermission = 'read') => {
  return async (req, res, next) => {
    try {
      const headerKey = req.headers['x-api-key'];
      const authHeader = req.headers.authorization || '';
      const bearerKey = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
      const rawKey = headerKey || bearerKey;

      if (!rawKey) {
        return res.status(401).json({
          success: false,
          message: 'Agent authentication failed: API key required in x-api-key header',
        });
      }

      const apiKeyHash = hashApiKey(String(rawKey).trim());
      const agent = await Agent.findOne({ apiKeyHash });

      if (!agent) {
        return res.status(401).json({
          success: false,
          message: 'Agent authentication failed: invalid API key',
        });
      }

      if (!agent.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Agent access denied: agent is deactivated',
        });
      }

      if (requiredPermission === 'write' && agent.permissions !== 'write') {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: agent has read-only permissions',
        });
      }

      agent.lastUsedAt = new Date();
      await agent.save();

      req.agent = agent;
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Agent authentication error',
        error: error.message,
      });
    }
  };
};

module.exports = { hashApiKey, agentProtect };
