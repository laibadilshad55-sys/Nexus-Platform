const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const User = require('../models/User');

// ✅ ADD THIS ROUTE - Update investor profile
router.put('/profile', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { bio, location, investmentStage, investmentInterests, minimumInvestment, maximumInvestment, portfolioCompanies } = req.body;
    
    console.log('Updating investor:', userId);
    console.log('Update data:', req.body);
    
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Initialize profile if it doesn't exist
    if (!user.profile) {
      user.profile = {};
    }
    
    // Update fields
    if (bio !== undefined) user.profile.bio = bio;
    if (location !== undefined) user.profile.location = location;
    if (investmentStage !== undefined) user.profile.investmentStage = investmentStage;
    if (investmentInterests !== undefined) user.profile.investmentInterests = investmentInterests;
    if (minimumInvestment !== undefined) user.profile.minimumInvestment = minimumInvestment;
    if (maximumInvestment !== undefined) user.profile.maximumInvestment = maximumInvestment;
    if (portfolioCompanies !== undefined) user.profile.portfolioCompanies = portfolioCompanies;
    
    await user.save();
    
    res.json({ 
      success: true, 
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profile: user.profile
      }
    });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET investor profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;