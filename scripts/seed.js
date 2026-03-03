/**
 * Seed script - Run after docker-compose up to populate demo data
 * Usage: docker exec ecommerce-products node /tmp/seed.js
 * Or run locally: node scripts/seed.js
 */
const mongoose = require('mongoose');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const MONGO_URL = process.env.MONGODB_URL || 'mongodb://mongouser:mongopass@localhost:27017/ecomproducts?authSource=admin';
const PG_URL = process.env.DATABASE_URL || 'postgresql://ecomuser:ecompass@localhost:5432/ecomdb';

const products = [
  { name: 'Wireless Noise-Cancelling Headphones', description: 'Premium over-ear headphones with 30hr battery life and adaptive noise cancellation', price: 299.99, originalPrice: 399.99, category: 'Electronics', subcategory: 'Audio', thumbnail: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400', images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'], stock: 150, sku: 'ELEC-001', rating: 4.8, reviewCount: 2341, featured: true, tags: ['headphones', 'wireless', 'audio'], specs: { battery: '30 hours', connectivity: 'Bluetooth 5.2', weight: '250g' } },
  { name: 'Smart Watch Pro X', description: 'Advanced fitness tracking with GPS, heart rate monitor, and 5-day battery', price: 449.99, originalPrice: 599.99, category: 'Electronics', subcategory: 'Wearables', thumbnail: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400', images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'], stock: 89, sku: 'ELEC-002', rating: 4.6, reviewCount: 1205, featured: true, tags: ['smartwatch', 'fitness', 'wearable'], specs: { display: '1.4" AMOLED', battery: '5 days', waterResistant: 'IP68' } },
  { name: 'Mechanical Keyboard RGB', description: 'Tactile mechanical switches with per-key RGB lighting and aluminum frame', price: 159.99, category: 'Electronics', subcategory: 'Peripherals', thumbnail: 'https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=400', images: ['https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=800'], stock: 200, sku: 'ELEC-003', rating: 4.7, reviewCount: 892, tags: ['keyboard', 'gaming', 'mechanical'], specs: { switches: 'Cherry MX Blue', layout: 'TKL', backlight: 'Per-key RGB' } },
  { name: 'Ultrawide 34" Monitor', description: '34-inch curved ultrawide QHD display, 165Hz, 1ms response time', price: 749.99, originalPrice: 899.99, category: 'Electronics', subcategory: 'Displays', thumbnail: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400', images: ['https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800'], stock: 45, sku: 'ELEC-004', rating: 4.9, reviewCount: 456, featured: true, tags: ['monitor', 'ultrawide', 'gaming'], specs: { resolution: '3440x1440', refreshRate: '165Hz', panel: 'IPS' } },
  { name: 'Ergonomic Office Chair', description: 'Lumbar support, adjustable armrests, breathable mesh back for all-day comfort', price: 389.99, originalPrice: 549.99, category: 'Furniture', subcategory: 'Seating', thumbnail: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=400', images: ['https://images.unsplash.com/photo-1592078615290-033ee584e267?w=800'], stock: 67, sku: 'FURN-001', rating: 4.5, reviewCount: 1834, featured: true, tags: ['chair', 'office', 'ergonomic'], specs: { maxWeight: '150kg', adjustableHeight: '42-52cm', material: 'Mesh' } },
  { name: 'Standing Desk Electric', description: 'Height-adjustable electric standing desk, 140x70cm tabletop, programmable presets', price: 599.99, category: 'Furniture', subcategory: 'Desks', thumbnail: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400', images: ['https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800'], stock: 34, sku: 'FURN-002', rating: 4.4, reviewCount: 623, tags: ['desk', 'standing', 'office'], specs: { size: '140x70cm', heightRange: '62-127cm', motorNoise: '<50dB' } },
  { name: 'Running Shoes Air Max', description: 'Lightweight responsive cushioning for long-distance running, breathable mesh upper', price: 129.99, originalPrice: 159.99, category: 'Sports', subcategory: 'Footwear', thumbnail: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400', images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800'], stock: 300, sku: 'SPRT-001', rating: 4.6, reviewCount: 3421, featured: true, tags: ['shoes', 'running', 'sports'], specs: { weight: '280g', dropHeight: '10mm', upper: 'Engineered Mesh' } },
  { name: 'Yoga Mat Premium', description: '6mm thick non-slip yoga mat, eco-friendly TPE material with alignment lines', price: 49.99, category: 'Sports', subcategory: 'Yoga', thumbnail: 'https://images.unsplash.com/photo-1601925228080-10bdfa2c1c43?w=400', images: ['https://images.unsplash.com/photo-1601925228080-10bdfa2c1c43?w=800'], stock: 500, sku: 'SPRT-002', rating: 4.7, reviewCount: 2104, tags: ['yoga', 'mat', 'fitness'], specs: { thickness: '6mm', material: 'TPE', size: '183x61cm' } },
  { name: 'Protein Powder Whey', description: 'Premium whey protein isolate, 25g protein per serving, 30 servings, chocolate flavor', price: 54.99, originalPrice: 69.99, category: 'Health', subcategory: 'Supplements', thumbnail: 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=400', images: ['https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=800'], stock: 800, sku: 'HLTH-001', rating: 4.5, reviewCount: 4521, tags: ['protein', 'fitness', 'supplement'], specs: { servings: 30, proteinPerServing: '25g', calories: 130 } },
  { name: 'Minimalist Backpack 25L', description: 'Water-resistant minimalist daypack with laptop sleeve and hidden pockets', price: 89.99, originalPrice: 119.99, category: 'Fashion', subcategory: 'Bags', thumbnail: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400', images: ['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800'], stock: 180, sku: 'FASH-001', rating: 4.8, reviewCount: 1567, featured: true, tags: ['backpack', 'travel', 'laptop'], specs: { capacity: '25L', laptopSize: 'Up to 15"', material: 'Ripstop Nylon' } },
  { name: 'Coffee Maker Espresso', description: 'Professional-grade espresso machine with steam wand, 15-bar pressure', price: 299.99, originalPrice: 399.99, category: 'Home & Kitchen', subcategory: 'Coffee', thumbnail: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400', images: ['https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800'], stock: 95, sku: 'HOME-001', rating: 4.6, reviewCount: 934, tags: ['coffee', 'espresso', 'kitchen'], specs: { pressure: '15 bar', boilerType: 'Thermoblock', waterTank: '2.0L' } },
  { name: 'Wireless Charging Pad', description: 'Qi-certified 15W fast wireless charger compatible with all Qi devices', price: 34.99, category: 'Electronics', subcategory: 'Accessories', thumbnail: 'https://images.unsplash.com/photo-1591370874773-6702e8f12fd8?w=400', images: ['https://images.unsplash.com/photo-1591370874773-6702e8f12fd8?w=800'], stock: 450, sku: 'ELEC-005', rating: 4.3, reviewCount: 2876, tags: ['wireless', 'charging', 'accessories'], specs: { maxPower: '15W', compatibility: 'Qi universal', cable: 'USB-C included' } },
];

async function seedMongoDB() {
  await mongoose.connect(MONGO_URL);
  const productSchema = new mongoose.Schema({
    name: String, description: String, price: Number, originalPrice: Number,
    category: String, subcategory: String, images: [String], thumbnail: String,
    stock: Number, sku: String, rating: Number, reviewCount: Number,
    featured: Boolean, active: { type: Boolean, default: true }, tags: [String], specs: mongoose.Schema.Types.Mixed
  }, { timestamps: true });
  productSchema.index({ name: 'text', description: 'text', tags: 'text' });
  const Product = mongoose.models.Product || mongoose.model('Product', productSchema);

  await Product.deleteMany({});
  const inserted = await Product.insertMany(products);
  console.log(`✅ Inserted ${inserted.length} products into MongoDB`);
  await mongoose.disconnect();
}

async function seedPostgres() {
  const pool = new Pool({ connectionString: PG_URL });
  const adminHash = await bcrypt.hash('Admin1234!', 12);
  const customerHash = await bcrypt.hash('Customer123!', 12);

  await pool.query(`
    INSERT INTO users (email, password_hash, name, role) VALUES
      ('admin@nexusshop.com', $1, 'Admin User', 'admin'),
      ('jane@nexusshop.com', $2, 'Jane Smith', 'customer'),
      ('john@nexusshop.com', $2, 'John Doe', 'customer')
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
  `, [adminHash, customerHash]);

  console.log('✅ Seeded users into PostgreSQL');
  console.log('   admin@nexusshop.com / Admin1234!');
  console.log('   jane@nexusshop.com / Customer123!');
  await pool.end();
}

(async () => {
  try {
    console.log('🌱 Seeding database...');
    await seedMongoDB();
    await seedPostgres();
    console.log('✅ Seeding complete!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
})();
