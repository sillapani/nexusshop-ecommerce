const router = require('express').Router();
const Product = require('../models/Product');

// GET /api/admin/products
router.get('/', async (req, res) => {
  const { page = 1, limit = 20, search, category, isActive } = req.query;
  const filter = {};
  if (search) filter.$text = { $search: search };
  if (category) filter.category = category;
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    Product.find(filter).sort('-createdAt').skip(skip).limit(+limit).select('-reviews'),
    Product.countDocuments(filter),
  ]);
  res.json({ products, total, page: +page, limit: +limit });
});

// POST /api/admin/products
router.post('/', async (req, res) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/admin/products/:id
router.put('/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/admin/products/:id (soft delete)
router.delete('/:id', async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({ message: 'Product deactivated' });
});

// PATCH /api/admin/products/:id/stock
router.patch('/:id/stock', async (req, res) => {
  const { stock } = req.body;
  const product = await Product.findByIdAndUpdate(req.params.id, { stock }, { new: true });
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({ id: product._id, stock: product.stock });
});

module.exports = router;
