const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    storeName: {
      type: String,
      default: 'StrideLab Athletics Admin',
      trim: true,
    },
    supportEmail: {
      type: String,
      default: 'ops@stridelab-demo.local',
      trim: true,
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
    },
    defaultLowStockThreshold: {
      type: Number,
      default: 10,
      min: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
