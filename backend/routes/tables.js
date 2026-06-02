const express = require('express');
const Table = require('../models/Table');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/tables — Get all tables
router.get('/', protect, async (req, res) => {
  try {
    const tables = await Table.find().sort({ number: 1 }).populate('assignedTo', 'name email');
    res.json(tables);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/tables — Add a new table (admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { number } = req.body;
    if (!number || number < 1 || number > 50) {
      return res.status(400).json({ message: 'Table number must be between 1 and 50' });
    }
    const existing = await Table.findOne({ number });
    if (existing) {
      return res.status(400).json({ message: `Table ${number} already exists` });
    }
    const table = await Table.create({ number, status: 'free' });
    res.status(201).json(table);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/tables/:id — Toggle table status
router.put('/:id', protect, async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }

    if (req.body.status) {
      table.status = req.body.status;
    } else {
      table.status = table.status === 'free' ? 'occupied' : 'free';
    }

    await table.save();
    const populated = await Table.findById(table._id).populate('assignedTo', 'name email');
    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/tables/:id — Delete a table (admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const table = await Table.findByIdAndDelete(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }
    res.json({ message: `Table ${table.number} deleted` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/tables/seed — Seed 12 tables (admin only, re-seed with force=true)
router.post('/seed', protect, adminOnly, async (req, res) => {
  try {
    const count = await Table.countDocuments();

    if (req.body.force === true) {
      await Table.deleteMany({});
    } else if (count > 0) {
      return res.status(400).json({ message: 'Tables already exist. Use { force: true } to re-seed.' });
    }

    const tables = [];
    for (let i = 1; i <= 12; i++) {
      tables.push({ number: i, status: 'free' });
    }

    await Table.insertMany(tables);
    res.status(201).json({ message: '12 tables created successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/tables/:id/assign — Assign a waiter to a table (admin only)
router.put('/:id/assign', protect, adminOnly, async (req, res) => {
  try {
    const { waiterId } = req.body;
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }

    if (!waiterId) {
      table.assignedTo = null;
    } else {
      const waiter = await User.findById(waiterId);
      if (!waiter || waiter.role !== 'waiter') {
        return res.status(400).json({ message: 'Invalid waiter' });
      }
      table.assignedTo = waiterId;
    }

    await table.save();
    const populated = await Table.findById(table._id).populate('assignedTo', 'name email');
    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
