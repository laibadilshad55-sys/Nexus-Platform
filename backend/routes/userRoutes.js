const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/User');

// Get all users except myself
router.get('/all', authMiddleware, async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user.userId } })
      .select('name email role profile.avatar profile.bio profile.company profile.location profile.investmentStage profile.investmentInterests profile.totalInvestments profile.minimumInvestment profile.maximumInvestment profile.portfolioCompanies')
      .limit(50);
    
    res.json({ success: true, users });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Search users by name
router.get('/search', authMiddleware, async (req, res) => {
  try {
    const { q } = req.query;
    const users = await User.find({
      _id: { $ne: req.user.userId },
      name: { $regex: q, $options: 'i' }
    }).select('name email role profile.avatar profile.bio profile.company profile.location')
      .limit(20);
    
    res.json({ success: true, users });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .select('name email role profile.avatar profile.bio profile.company profile.location profile.investmentStage profile.investmentInterests profile.totalInvestments profile.minimumInvestment profile.maximumInvestment profile.portfolioCompanies');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({ success: true, user });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;