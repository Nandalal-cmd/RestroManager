const express = require('express');
const Order = require('../models/Order');
const Table = require('../models/Table');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/billing/:orderId — Get bill for an order
router.get('/:orderId', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId).populate('table');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const bill = {
      orderId: order._id,
      tableNumber: order.table?.number || 'Deleted',
      items: order.items.map((item) => ({
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.price * item.quantity,
      })),
      totalAmount: order.totalAmount,
      status: order.status,
      isPaid: order.isPaid,
      paymentMethod: order.paymentMethod,
      date: order.createdAt,
    };

    res.json(bill);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/billing/:orderId/pay — Mark order as paid
router.put('/:orderId/pay', protect, async (req, res) => {
  try {
    const { paymentMethod } = req.body;

    if (!paymentMethod || !['Cash', 'Online'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Please select a payment method: Cash or Online' });
    }

    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.isPaid = true;
    order.status = 'Pay';
    order.paymentMethod = paymentMethod;
    await order.save();

    // Free the table if no other active orders remain
    const activeOrders = await Order.countDocuments({
      table: order.table,
      status: { $ne: 'Pay' },
    });
    if (activeOrders === 0) {
      await Table.findByIdAndUpdate(order.table, { status: 'free' });
    }

    res.json({ message: 'Payment recorded', order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
