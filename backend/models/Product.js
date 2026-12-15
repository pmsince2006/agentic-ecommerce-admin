const mongoose = require('mongoose');

const PRODUCT_CATEGORIES = [
  'Running Shoes',
  'Basketball Shoes',
  'Lifestyle Sneakers',
  'Apparel',
  'Accessories',
];

const sizeVariantSchema = new mongoose.Schema(
  {
    size: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: PRODUCT_CATEGORIES,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be non-negative'],
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    sizes: {
      type: [sizeVariantSchema],
      default: [],
    },
    stockQuantity: {
      type: Number,
      required: true,
      min: [0, 'Stock quantity cannot be negative'],
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 10,
    },
  },
  { timestamps: true }
);

productSchema.pre('validate', function syncStockFromSizes(next) {
  if (Array.isArray(this.sizes) && this.sizes.length > 0) {
    this.stockQuantity = this.sizes.reduce((sum, item) => sum + Number(item.stock || 0), 0);
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
module.exports.PRODUCT_CATEGORIES = PRODUCT_CATEGORIES;
