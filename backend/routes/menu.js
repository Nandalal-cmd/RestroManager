const express = require('express');
const MenuItem = require('../models/MenuItem');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/menu — Get all menu items
router.get('/', protect, async (req, res) => {
  try {
    const { category } = req.query;
    const filter = category ? { category } : {};
    const items = await MenuItem.find(filter).sort({ category: 1, name: 1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/menu — Add new menu item (admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { name, price, category, description, image } = req.body;
    const item = await MenuItem.create({ name, price, category, description, image });
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/menu/:id — Update menu item (admin only)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const item = await MenuItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/menu/:id — Delete menu item (admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    res.json({ message: 'Item removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/menu/seed — Seed sample menu items
router.post('/seed', async (req, res) => {
  try {
    const count = await MenuItem.countDocuments();
    if (count > 0) {
      return res.status(400).json({ message: 'Menu items already exist' });
    }

    const sampleItems = [
      { name: 'Chicken Tikka', price: 299, category: 'Starters', description: 'Grilled chicken marinated in spicy yogurt' },
      { name: 'Paneer Tikka', price: 249, category: 'Starters', description: 'Cottage cheese marinated in spices & grilled' },
      { name: 'Samosa (3 pcs)', price: 89, category: 'Starters', description: 'Crispy fried pastry filled with spiced potatoes' },
      { name: 'Butter Chicken', price: 399, category: 'Main Course', description: 'Creamy tomato-based curry with tender chicken' },
      { name: 'Chicken Biryani', price: 349, category: 'Main Course', description: 'Fragrant basmati rice layered with spiced chicken' },
      { name: 'Paneer Butter Masala', price: 299, category: 'Main Course', description: 'Rich & creamy paneer curry in tomato gravy' },
      { name: 'Dal Tadka', price: 199, category: 'Main Course', description: 'Yellow lentils tempered with ghee & spices' },
      { name: 'Naan (Butter)', price: 49, category: 'Main Course', description: 'Soft leavened bread brushed with butter' },
      { name: 'Gulab Jamun (2 pcs)', price: 99, category: 'Desserts', description: 'Deep-fried milk dumplings soaked in rose syrup' },
      { name: 'Ice Cream (Vanilla)', price: 79, category: 'Desserts', description: 'Classic vanilla ice cream' },
      { name: 'Masala Chai', price: 49, category: 'Beverages', description: 'Spiced Indian tea with milk' },
      { name: 'Mango Lassi', price: 99, category: 'Beverages', description: 'Creamy yogurt drink with ripe mango' },
      { name: 'Fresh Lime Water', price: 39, category: 'Beverages', description: 'Refreshing lime juice with a hint of salt' },
      { name: 'Cold Coffee', price: 129, category: 'Beverages', description: 'Chilled coffee blended with milk & ice' },
    ];

    await MenuItem.insertMany(sampleItems);
    res.status(201).json({ message: `${sampleItems.length} sample menu items created` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
