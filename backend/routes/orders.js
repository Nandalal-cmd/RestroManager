const express = require('express');
const Order = require('../models/Order');
const Table = require('../models/Table');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/orders — Create a new order
router.post('/', protect, async (req, res) => {
  try {
    const { table, items } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'No items in order' });
    }

    // Calculate total
    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const order = await Order.create({
      table,
      items,
      totalAmount,
      status: 'Pending',
      createdBy: req.user._id,
    });

    // Mark table as occupied
    await Table.findByIdAndUpdate(table, { status: 'occupied' });

    const populatedOrder = await Order.findById(order._id).populate('table').populate('createdBy', 'name email');
    res.status(201).json(populatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/orders — Get all orders (filter by status or today)
router.get('/', protect, async (req, res) => {
  try {
    const { status, today, createdBy } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (createdBy) filter.createdBy = createdBy;

    if (today === 'true') {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      filter.createdAt = { $gte: startOfDay };
    }

    const orders = await Order.find(filter)
      .populate('table')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/orders/:id/status — Update order status
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.status = status;
    await order.save();

    // If Pay, free the table (only if no other active orders on that table)
    if (status === 'Pay') {
      const activeOrders = await Order.countDocuments({
        table: order.table,
        status: { $ne: 'Pay' },
      });
      if (activeOrders === 0) {
        await Table.findByIdAndUpdate(order.table, { status: 'free' });
      }
    }

    const populatedOrder = await Order.findById(order._id).populate('table').populate('createdBy', 'name email');
    res.json(populatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/orders/:id/items — Add items to an existing order
router.put('/:id/items', protect, async (req, res) => {
  try {
    const { items } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'No items provided' });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status === 'Pay') {
      return res.status(400).json({ message: 'Cannot add items to a completed order' });
    }

    order.items.push(...items);

    order.totalAmount = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    await order.save();

    const populatedOrder = await Order.findById(order._id).populate('table').populate('createdBy', 'name email');
    res.json(populatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/orders/waiter-stats — Get waiter performance stats (admin only)
const { adminOnly } = require('../middleware/auth');
router.get('/waiter-stats', protect, adminOnly, async (req, res) => {
  try {
    const User = require('../models/User');
    const Table = require('../models/Table');
    const waiters = await User.find({ role: 'waiter' }).select('name email');

    const stats = await Promise.all(waiters.map(async (waiter) => {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const todayOrders = await Order.find({
        createdBy: waiter._id,
        createdAt: { $gte: startOfDay },
      });

      const tablesAssigned = await Table.find({ assignedTo: waiter._id }).select('number status');

      return {
        _id: waiter._id,
        name: waiter.name,
        email: waiter.email,
        todayOrders: todayOrders.length,
        pendingOrders: todayOrders.filter((o) => o.status === 'Pending').length,
        processingOrders: todayOrders.filter((o) => o.status === 'Processing').length,
        payOrders: todayOrders.filter((o) => o.status === 'Pay').length,
        totalRevenue: todayOrders.filter((o) => o.status === 'Pay').reduce((sum, o) => sum + o.totalAmount, 0),
        assignedTables: tablesAssigned,
      };
    }));

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
