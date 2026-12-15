const Setting = require('../models/Setting');

exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({});
    }
    res.json({ settings });
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) {
      settings = new Setting();
    }

    if (req.body.storeName !== undefined) settings.storeName = String(req.body.storeName).trim();
    if (req.body.supportEmail !== undefined) settings.supportEmail = String(req.body.supportEmail).trim();
    if (req.body.currency !== undefined) settings.currency = String(req.body.currency).trim();
    if (req.body.defaultLowStockThreshold !== undefined) {
      settings.defaultLowStockThreshold = Math.max(0, Number(req.body.defaultLowStockThreshold) || 0);
    }

    await settings.save();
    res.json({ settings });
  } catch (error) {
    next(error);
  }
};
