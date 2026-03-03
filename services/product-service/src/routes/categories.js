const router = require('express').Router();
const Product = require('../models/Product');

// GET /api/categories
router.get('/', async (req, res) => {
  try {
    const categories = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 }, subcategories: { $addToSet: '$subcategory' } } },
      { $project: { name: '$_id', count: 1, subcategories: 1, _id: 0 } },
      { $sort: { name: 1 } },
    ]);
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

module.exports = router;
