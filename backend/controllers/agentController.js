const crypto = require('crypto');
const Agent = require('../models/Agent');
const { hashApiKey } = require('../middleware/agentAuth');

exports.listAgents = async (req, res, next) => {
  try {
    const agents = await Agent.find()
      .select('-apiKeyHash')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ agents });
  } catch (error) {
    next(error);
  }
};

exports.createAgent = async (req, res, next) => {
  try {
    const { name, permissions = 'read' } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Agent name is required' });
    }
    if (!['read', 'write'].includes(permissions)) {
      return res.status(400).json({ message: 'Permissions must be read or write' });
    }

    const rawApiKey = `agk_${crypto.randomBytes(24).toString('hex')}`;
    const apiKeyHash = hashApiKey(rawApiKey);
    const keyPrefix = `${rawApiKey.slice(0, 10)}...${rawApiKey.slice(-4)}`;

    const agent = await Agent.create({
      name: String(name).trim(),
      apiKeyHash,
      keyPrefix,
      permissions,
      isActive: true,
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: 'Agent created. Copy the API key now — it will not be shown again.',
      apiKey: rawApiKey,
      agent: {
        _id: agent._id,
        name: agent.name,
        keyPrefix: agent.keyPrefix,
        permissions: agent.permissions,
        isActive: agent.isActive,
        createdAt: agent.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateAgent = async (req, res, next) => {
  try {
    const agent = await Agent.findById(req.params.id).select('-apiKeyHash');
    if (!agent) {
      return res.status(404).json({ message: 'Agent not found' });
    }

    if (req.body.name !== undefined) {
      agent.name = String(req.body.name).trim();
    }
    if (req.body.permissions !== undefined) {
      if (!['read', 'write'].includes(req.body.permissions)) {
        return res.status(400).json({ message: 'Permissions must be read or write' });
      }
      agent.permissions = req.body.permissions;
    }
    if (req.body.isActive !== undefined) {
      agent.isActive = Boolean(req.body.isActive);
    }

    await agent.save();
    res.json({ agent });
  } catch (error) {
    next(error);
  }
};

exports.deleteAgent = async (req, res, next) => {
  try {
    const agent = await Agent.findByIdAndDelete(req.params.id);
    if (!agent) {
      return res.status(404).json({ message: 'Agent not found' });
    }
    res.json({ message: 'Agent deleted' });
  } catch (error) {
    next(error);
  }
};
