const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String },
  createdAt: { type: Date, default: Date.now },
});

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, index: true },
  slug: { type: String, unique: true, index: true },
  description: { type: String },
  shortDescription: { type: String },
  price: { type: Number, required: true, min: 0 },
  comparePrice: { type: Number },
  sku: { type: String, unique: true, sparse: true },
  category: { type: String, required: true, index: true },
  subcategory: { type: String },
  brand: { type: String, index: true },
  images: [{ url: String, alt: String, isPrimary: Boolean }],
  stock: { type: Number, default: 0, min: 0 },
  tags: [String],
  attributes: { type: Map, of: String },
  ratings: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 },
  },
  reviews: [reviewSchema],
  isFeatured: { type: Boolean, default: false, index: true },
  isActive: { type: Boolean, default: true, index: true },
  weight: Number,
  dimensions: { length: Number, width: Number, height: Number },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

productSchema.index({ name: 'text', description: 'text', tags: 'text', brand: 'text' });
productSchema.index({ price: 1 });
productSchema.index({ 'ratings.average': -1 });
productSchema.index({ category: 1, isActive: 1 });

productSchema.pre('save', function(next) {
  if (!this.slug) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
