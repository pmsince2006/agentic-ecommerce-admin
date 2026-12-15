require('dotenv').config();
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const InventoryHistory = require('../models/InventoryHistory');
const Setting = require('../models/Setting');

const DEMO_USERS = [
  {
    name: 'Alex Rivera',
    email: 'admin@stridelab.demo',
    password: 'Admin@123',
    role: 'admin',
    isActive: true,
  },
  {
    name: 'Jordan Chen',
    email: 'inventory@stridelab.demo',
    password: 'Inventory@123',
    role: 'inventory_manager',
    isActive: true,
  },
  {
    name: 'Samira Patel',
    email: 'analyst@stridelab.demo',
    password: 'Analyst@123',
    role: 'analyst',
    isActive: true,
  },
];

// 22 Nike-inspired representative demonstration products across 5 categories
const SAMPLE_PRODUCTS = [
  // 1. Running Shoes (5)
  {
    name: 'AeroStride Pegasus 41',
    sku: 'SL-RUN-101',
    category: 'Running Shoes',
    description: 'Responsive dual-foam daily road runner built for high-mileage comfort.',
    price: 140,
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 12 },
      { size: 'US 9', stock: 18 },
      { size: 'US 10', stock: 15 },
      { size: 'US 11', stock: 9 },
    ],
    lowStockThreshold: 12,
  },
  {
    name: 'VaporPulse Carbon Racer 3',
    sku: 'SL-RUN-102',
    category: 'Running Shoes',
    description: 'Full-length carbon-plate marathon racer with featherweight engineered mesh.',
    price: 250,
    imageUrl: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 2 },
      { size: 'US 9', stock: 3 },
      { size: 'US 10', stock: 2 },
      { size: 'US 11', stock: 1 },
    ],
    lowStockThreshold: 10,
  },
  {
    name: 'TerraGrip Trail Shield',
    sku: 'SL-RUN-103',
    category: 'Running Shoes',
    description: 'Water-repellent trail runner with multi-directional lugged rubber outsole.',
    price: 160,
    imageUrl: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 10 },
      { size: 'US 9', stock: 14 },
      { size: 'US 10', stock: 11 },
      { size: 'US 11', stock: 7 },
    ],
    lowStockThreshold: 10,
  },
  {
    name: 'CloudFlex Tempo Glide',
    sku: 'SL-RUN-104',
    category: 'Running Shoes',
    description: 'Lightweight tempo trainer engineered for speed intervals and track work.',
    price: 135,
    imageUrl: 'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 0 },
      { size: 'US 9', stock: 0 },
      { size: 'US 10', stock: 0 },
      { size: 'US 11', stock: 0 },
    ],
    lowStockThreshold: 8,
  },
  {
    name: 'Infinity Cushion Max 4',
    sku: 'SL-RUN-105',
    category: 'Running Shoes',
    description: 'Maximum-stack recovery runner with rocker geometry for smooth transitions.',
    price: 165,
    imageUrl: 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 9 },
      { size: 'US 9', stock: 12 },
      { size: 'US 10', stock: 10 },
      { size: 'US 11', stock: 8 },
    ],
    lowStockThreshold: 10,
  },

  // 2. Basketball Shoes (4)
  {
    name: 'CourtFlight Pro Low',
    sku: 'SL-BSK-201',
    category: 'Basketball Shoes',
    description: 'Low-cut court shoe with forefoot air unit for explosive first-step quickness.',
    price: 155,
    imageUrl: 'https://images.unsplash.com/photo-1579338559194-a162d19bf842?w=600&q=80',
    sizes: [
      { size: 'US 9', stock: 11 },
      { size: 'US 10', stock: 16 },
      { size: 'US 11', stock: 14 },
      { size: 'US 12', stock: 8 },
    ],
    lowStockThreshold: 12,
  },
  {
    name: 'ApexDunk High Impact',
    sku: 'SL-BSK-202',
    category: 'Basketball Shoes',
    description: 'High-collar lockdown basketball sneaker with herringbone traction pattern.',
    price: 175,
    imageUrl: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=600&q=80',
    sizes: [
      { size: 'US 9', stock: 2 },
      { size: 'US 10', stock: 2 },
      { size: 'US 11', stock: 1 },
      { size: 'US 12', stock: 1 },
    ],
    lowStockThreshold: 10,
  },
  {
    name: 'SkyRise Playmaker 2',
    sku: 'SL-BSK-203',
    category: 'Basketball Shoes',
    description: 'Breathable knit upper paired with lateral outrigger stability for guards.',
    price: 130,
    imageUrl: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600&q=80',
    sizes: [
      { size: 'US 9', stock: 14 },
      { size: 'US 10', stock: 19 },
      { size: 'US 11', stock: 12 },
      { size: 'US 12', stock: 9 },
    ],
    lowStockThreshold: 10,
  },
  {
    name: 'RimForce Elite Mid',
    sku: 'SL-BSK-204',
    category: 'Basketball Shoes',
    description: 'Dual-density heel cushioning built for forward and center impact protection.',
    price: 185,
    imageUrl: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80',
    sizes: [
      { size: 'US 9', stock: 7 },
      { size: 'US 10', stock: 9 },
      { size: 'US 11', stock: 8 },
      { size: 'US 12', stock: 6 },
    ],
    lowStockThreshold: 10,
  },

  // 3. Lifestyle Sneakers (5)
  {
    name: 'MetroClassic Air 90',
    sku: 'SL-LIF-301',
    category: 'Lifestyle Sneakers',
    description: 'Heritage-inspired street sneaker with visible heel window and suede overlays.',
    price: 130,
    imageUrl: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 16 },
      { size: 'US 9', stock: 22 },
      { size: 'US 10', stock: 20 },
      { size: 'US 11', stock: 14 },
    ],
    lowStockThreshold: 12,
  },
  {
    name: 'UrbanCourt Force Low',
    sku: 'SL-LIF-302',
    category: 'Lifestyle Sneakers',
    description: 'Crisp tumbled-leather everyday low-top sneaker with cupsole cushioning.',
    price: 115,
    imageUrl: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 20 },
      { size: 'US 9', stock: 25 },
      { size: 'US 10', stock: 24 },
      { size: 'US 11', stock: 18 },
    ],
    lowStockThreshold: 15,
  },
  {
    name: 'RetroDunk Varsity Pack',
    sku: 'SL-LIF-303',
    category: 'Lifestyle Sneakers',
    description: 'Two-tone collegiate colorway leather sneaker with padded tongue.',
    price: 120,
    imageUrl: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 1 },
      { size: 'US 9', stock: 2 },
      { size: 'US 10', stock: 2 },
      { size: 'US 11', stock: 0 },
    ],
    lowStockThreshold: 10,
  },
  {
    name: 'PulseMax 270 Street',
    sku: 'SL-LIF-304',
    category: 'Lifestyle Sneakers',
    description: 'Slip-on knit collar sneaker with oversized 270-degree lifestyle heel unit.',
    price: 160,
    imageUrl: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 10 },
      { size: 'US 9', stock: 15 },
      { size: 'US 10', stock: 12 },
      { size: 'US 11', stock: 9 },
    ],
    lowStockThreshold: 10,
  },
  {
    name: 'WaffleRunner Heritage 77',
    sku: 'SL-LIF-305',
    category: 'Lifestyle Sneakers',
    description: 'Vintage nylon and suede runner featuring iconic waffle-lug outsole.',
    price: 105,
    imageUrl: 'https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?w=600&q=80',
    sizes: [
      { size: 'US 8', stock: 8 },
      { size: 'US 9', stock: 11 },
      { size: 'US 10', stock: 9 },
      { size: 'US 11', stock: 6 },
    ],
    lowStockThreshold: 10,
  },

  // 4. Apparel (4)
  {
    name: 'TechFleece Full-Zip Hoodie',
    sku: 'SL-APP-401',
    category: 'Apparel',
    description: 'Structured double-sided spacer fleece hoodie with articulated sleeves.',
    price: 125,
    imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80',
    sizes: [
      { size: 'S', stock: 14 },
      { size: 'M', stock: 20 },
      { size: 'L', stock: 18 },
      { size: 'XL', stock: 10 },
    ],
    lowStockThreshold: 12,
  },
  {
    name: 'DryFit Aero Running Tee',
    sku: 'SL-APP-402',
    category: 'Apparel',
    description: 'Sweat-wicking breathable mesh training t-shirt with reflective chest seam.',
    price: 42,
    imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80',
    sizes: [
      { size: 'S', stock: 25 },
      { size: 'M', stock: 34 },
      { size: 'L', stock: 28 },
      { size: 'XL', stock: 16 },
    ],
    lowStockThreshold: 15,
  },
  {
    name: 'FlexStride 7-Inch Woven Shorts',
    sku: 'SL-APP-403',
    category: 'Apparel',
    description: '4-way stretch training shorts with zippered side pocket and brief liner.',
    price: 55,
    imageUrl: 'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=600&q=80',
    sizes: [
      { size: 'S', stock: 2 },
      { size: 'M', stock: 3 },
      { size: 'L', stock: 2 },
      { size: 'XL', stock: 1 },
    ],
    lowStockThreshold: 10,
  },
  {
    name: 'StormShield Packable Windbreaker',
    sku: 'SL-APP-404',
    category: 'Apparel',
    description: 'Ultralight water-resistant running jacket that packs into its chest pocket.',
    price: 110,
    imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=80',
    sizes: [
      { size: 'S', stock: 0 },
      { size: 'M', stock: 0 },
      { size: 'L', stock: 0 },
      { size: 'XL', stock: 0 },
    ],
    lowStockThreshold: 8,
  },

  // 5. Accessories (4)
  {
    name: 'ProElite Gym Duffel 45L',
    sku: 'SL-ACC-501',
    category: 'Accessories',
    description: 'Coated bottom training duffel with ventilated shoe compartment.',
    price: 68,
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80',
    sizes: [{ size: 'One Size', stock: 32 }],
    lowStockThreshold: 10,
  },
  {
    name: 'AeroWeave Training Cap',
    sku: 'SL-ACC-502',
    category: 'Accessories',
    description: 'Laser-perforated lightweight cap with moisture-wicking sweatband.',
    price: 32,
    imageUrl: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=600&q=80',
    sizes: [{ size: 'One Size', stock: 45 }],
    lowStockThreshold: 12,
  },
  {
    name: 'CushionCrew 3-Pack Socks',
    sku: 'SL-ACC-503',
    category: 'Accessories',
    description: 'Arch-compression athletic crew socks with reinforced heel and toe.',
    price: 24,
    imageUrl: 'https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?w=600&q=80',
    sizes: [
      { size: 'M (US 6-8)', stock: 26 },
      { size: 'L (US 9-12)', stock: 38 },
    ],
    lowStockThreshold: 15,
  },
  {
    name: 'HydroFlow Insulated Bottle 32oz',
    sku: 'SL-ACC-504',
    category: 'Accessories',
    description: 'Leakproof flip-spout training bottle with textured grip sleeve.',
    price: 28,
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&q=80',
    sizes: [{ size: '32oz', stock: 7 }],
    lowStockThreshold: 10,
  },
];

async function generateSampleFiles(products) {
  const sampleDir = path.resolve(__dirname, '../../sample-data');
  fs.mkdirSync(sampleDir, { recursive: true });

  // Build sample-data/inventory.xlsx ready for direct upload testing
  const inventoryRows = [
    { sku: 'SL-RUN-101', stockQuantity: 60, reason: 'Q4 flagship restock' },
    { sku: 'SL-RUN-102', stockQuantity: 24, reason: 'Marathon season replenishment' },
    { sku: 'SL-RUN-104', stockQuantity: 30, reason: 'Restocked CloudFlex Tempo Glide' },
    { sku: 'SL-BSK-202', stockQuantity: 22, reason: 'Playoff drop restock' },
    { sku: 'SL-LIF-303', stockQuantity: 28, reason: 'Varsity pack warehouse arrival' },
    { sku: 'SL-APP-403', stockQuantity: 35, reason: 'Apparel restock batch' },
    { sku: 'SL-APP-404', stockQuantity: 18, reason: 'Windbreaker shipment received' },
    { sku: 'SL-ACC-504', stockQuantity: 40, reason: 'Hydration restock' },
  ];

  const invSheet = XLSX.utils.json_to_sheet(inventoryRows);
  const invWorkbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(invWorkbook, invSheet, 'InventoryUpdate');
  XLSX.writeFile(invWorkbook, path.join(sampleDir, 'inventory.xlsx'));

  // Build sample-data/sales.csv
  const salesRows = products.slice(0, 12).map((p, idx) => {
    const qty = (idx % 4) + 1;
    const date = new Date();
    date.setDate(date.getDate() - idx);
    return {
      OrderID: `ORD-SAMPLE-${2001 + idx}`,
      SKU: p.sku,
      ProductName: p.name,
      Category: p.category,
      Size: p.sizes[0]?.size || 'Standard',
      Quantity: qty,
      UnitPrice: p.price,
      TotalAmount: Number((p.price * qty).toFixed(2)),
      SaleDate: date.toISOString().split('T')[0],
    };
  });
  const salesSheet = XLSX.utils.json_to_sheet(salesRows);
  const salesCsv = XLSX.utils.sheet_to_csv(salesSheet);
  fs.writeFileSync(path.join(sampleDir, 'sales.csv'), salesCsv, 'utf-8');
}

async function seed() {
  await connectDB();

  const force = process.argv.includes('--force');
  const existingProducts = await Product.countDocuments();
  const existingUsers = await User.countDocuments();

  if (!force && (existingProducts > 0 || existingUsers > 0)) {
    console.log(
      `Database already contains ${existingUsers} user(s) and ${existingProducts} product(s). Skipping destructive re-seed (pass --force to overwrite).`
    );
    await mongoose.connection.close();
    return;
  }

  console.log('Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Sale.deleteMany({}),
    InventoryHistory.deleteMany({}),
    Setting.deleteMany({}),
  ]);

  console.log('Inserting demo users...');
  for (const u of DEMO_USERS) {
    await User.create(u);
  }

  console.log('Inserting sample products...');
  const insertedProducts = [];
  for (const p of SAMPLE_PRODUCTS) {
    const stockQuantity = p.sizes.reduce((sum, s) => sum + s.stock, 0);
    const created = await Product.create({ ...p, stockQuantity });
    insertedProducts.push(created);
  }

  console.log('Inserting sample sales records (36 orders)...');
  const salesDocs = [];
  const now = new Date();
  for (let i = 0; i < 36; i += 1) {
    const product = insertedProducts[i % insertedProducts.length];
    const quantity = (i % 3) + 1;
    const daysAgo = Math.floor(i / 3); // spread across last 12 days
    const saleDate = new Date(now);
    saleDate.setDate(now.getDate() - daysAgo);
    saleDate.setHours(10 + (i % 9), (i * 13) % 60, 0, 0);

    salesDocs.push({
      orderId: `ORD-${1001 + i}`,
      product: product._id,
      productName: product.name,
      sku: product.sku,
      category: product.category,
      size: product.sizes[i % product.sizes.length]?.size || 'Standard',
      quantity,
      unitPrice: product.price,
      totalAmount: Number((product.price * quantity).toFixed(2)),
      saleDate,
    });
  }
  await Sale.insertMany(salesDocs);

  console.log('Inserting initial inventory history entries...');
  const historyDocs = insertedProducts.slice(0, 8).map((p, idx) => ({
    product: p._id,
    productName: p.name,
    sku: p.sku,
    size: '',
    previousStock: Math.max(0, p.stockQuantity - 5),
    updatedStock: p.stockQuantity,
    changeAmount: 5,
    reason: idx % 2 === 0 ? 'Initial warehouse intake' : 'Weekly cycle count adjustment',
    updatedBy: 'Alex Rivera (admin)',
  }));
  await InventoryHistory.insertMany(historyDocs);

  await Setting.create({
    storeName: 'StrideLab Athletics Admin',
    supportEmail: 'ops@stridelab-demo.local',
    currency: 'USD',
    defaultLowStockThreshold: 10,
  });

  await generateSampleFiles(insertedProducts);

  console.log('Seed complete!');
  console.log(`- Users: ${DEMO_USERS.length}`);
  console.log(`- Products: ${insertedProducts.length}`);
  console.log(`- Sales: ${salesDocs.length}`);
  console.log('- Sample files generated in sample-data/inventory.xlsx and sample-data/sales.csv');

  await mongoose.connection.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
