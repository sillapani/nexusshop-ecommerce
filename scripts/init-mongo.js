db = db.getSiblingDB('ecommerce');

// Products collection
db.createCollection('products');
db.products.createIndex({ name: 'text', description: 'text', tags: 'text' });
db.products.createIndex({ category: 1 });
db.products.createIndex({ price: 1 });
db.products.createIndex({ rating: -1 });
db.products.createIndex({ featured: 1 });

// Seed products
const products = [
  { name: 'Premium Wireless Headphones', description: 'Studio-quality sound with active noise cancellation and 40-hour battery life.', price: 299.99, comparePrice: 399.99, category: 'Electronics', brand: 'SoundPro', images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'], stock: 50, sku: 'ELEC-001', rating: 4.8, reviewCount: 1243, tags: ['headphones', 'wireless', 'audio'], featured: true, active: true, specifications: { connectivity: 'Bluetooth 5.0', battery: '40 hours', weight: '250g' } },
  { name: 'Mechanical Keyboard RGB', description: 'Tactile switches with customizable RGB lighting and aluminum frame.', price: 149.99, comparePrice: 199.99, category: 'Electronics', brand: 'KeyMaster', images: ['https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=600'], stock: 75, sku: 'ELEC-002', rating: 4.6, reviewCount: 892, tags: ['keyboard', 'gaming', 'rgb'], featured: true, active: true },
  { name: 'Ultra-Wide Monitor 34"', description: '3440x1440 IPS panel with 144Hz refresh rate and HDR400 support.', price: 649.99, comparePrice: 799.99, category: 'Electronics', brand: 'ViewPro', images: ['https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600'], stock: 30, sku: 'ELEC-003', rating: 4.9, reviewCount: 456, tags: ['monitor', 'ultrawide', 'gaming'], featured: false, active: true },
  { name: 'Smart Watch Series X', description: 'Health tracking, GPS, always-on display with 7-day battery life.', price: 449.99, comparePrice: 499.99, category: 'Electronics', brand: 'TechWear', images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'], stock: 100, sku: 'ELEC-004', rating: 4.7, reviewCount: 2341, tags: ['smartwatch', 'fitness', 'wearable'], featured: true, active: true },
  { name: 'Minimalist Running Shoes', description: 'Lightweight performance shoes with responsive cushioning.', price: 129.99, comparePrice: 160.00, category: 'Footwear', brand: 'StrideFit', images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600'], stock: 200, sku: 'SHOE-001', rating: 4.5, reviewCount: 678, tags: ['shoes', 'running', 'sport'], featured: true, active: true },
  { name: 'Leather Crossbody Bag', description: 'Genuine leather with adjustable strap and multiple compartments.', price: 189.99, category: 'Bags', brand: 'LuxLeather', images: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600'], stock: 40, sku: 'BAG-001', rating: 4.6, reviewCount: 234, tags: ['bag', 'leather', 'fashion'], featured: false, active: true },
  { name: 'Ergonomic Office Chair', description: 'Lumbar support, adjustable armrests, breathable mesh back.', price: 399.99, comparePrice: 549.99, category: 'Furniture', brand: 'ErgoPlus', images: ['https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600'], stock: 25, sku: 'FURN-001', rating: 4.7, reviewCount: 891, tags: ['chair', 'office', 'ergonomic'], featured: true, active: true },
  { name: 'Stainless Steel Water Bottle', description: '32oz insulated bottle keeps drinks cold 24h, hot 12h.', price: 34.99, comparePrice: 49.99, category: 'Sports', brand: 'HydroFlow', images: ['https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600'], stock: 500, sku: 'SPORT-001', rating: 4.4, reviewCount: 3421, tags: ['bottle', 'hydration', 'sport'], featured: false, active: true },
  { name: 'Wireless Charging Pad', description: 'Fast wireless charging, compatible with all Qi devices.', price: 39.99, comparePrice: 59.99, category: 'Electronics', brand: 'ChargeFlow', images: ['https://images.unsplash.com/photo-1586816001966-79b736744398?w=600'], stock: 150, sku: 'ELEC-005', rating: 4.3, reviewCount: 567, tags: ['charger', 'wireless', 'qi'], featured: false, active: true },
  { name: 'Premium Yoga Mat', description: 'Non-slip surface, 6mm thick, eco-friendly TPE material.', price: 79.99, comparePrice: 99.99, category: 'Sports', brand: 'ZenFit', images: ['https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600'], stock: 120, sku: 'SPORT-002', rating: 4.6, reviewCount: 892, tags: ['yoga', 'fitness', 'mat'], featured: false, active: true },
  { name: 'French Press Coffee Maker', description: '34oz borosilicate glass with stainless steel frame.', price: 49.99, comparePrice: 69.99, category: 'Kitchen', brand: 'BrewMaster', images: ['https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600'], stock: 80, sku: 'KITC-001', rating: 4.5, reviewCount: 1234, tags: ['coffee', 'kitchen', 'french press'], featured: false, active: true },
  { name: 'Noise-Cancelling Earbuds', description: 'True wireless earbuds with 30h total battery and IPX5 rating.', price: 179.99, comparePrice: 229.99, category: 'Electronics', brand: 'SoundPro', images: ['https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600'], stock: 90, sku: 'ELEC-006', rating: 4.7, reviewCount: 2109, tags: ['earbuds', 'wireless', 'noise-cancelling'], featured: true, active: true }
];

db.products.insertMany(products);
print('MongoDB seeded with ' + products.length + ' products');
