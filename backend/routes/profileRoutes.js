const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/User');

// @route GET /api/profile/me
// @desc Get logged-in user profile
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ success: true, user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route PUT /api/profile/me
// @desc Update logged-in user profile
router.put('/me', authMiddleware, async (req, res) => {
  try {
    const { name, bio, company, location, avatar, industry, stage, fundingNeeded, investmentHistory, preferences } = req.body;
    
    // Build update object dynamically
    const updateFields = {};
    if (name) updateFields.name = name;
    if (bio !== undefined) updateFields['profile.bio'] = bio;
    if (company !== undefined) updateFields['profile.company'] = company;
    if (location !== undefined) updateFields['profile.location'] = location;
    if (avatar !== undefined) updateFields['profile.avatar'] = avatar;
    if (industry !== undefined) updateFields['profile.industry'] = industry;
    if (stage !== undefined) updateFields['profile.stage'] = stage;
    if (fundingNeeded !== undefined) updateFields['profile.fundingNeeded'] = Number(fundingNeeded);
    if (investmentHistory) updateFields['profile.investmentHistory'] = investmentHistory;
    if (preferences) updateFields['profile.preferences'] = preferences;
    
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select('-password');
    
    res.json({ success: true, user });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route PUT /api/profile/profile-picture
// @desc Update profile picture
router.put('/profile-picture', authMiddleware, async (req, res) => {
  try {
    const { avatarUrl } = req.body;
    
    if (!avatarUrl) {
      return res.status(400).json({ message: 'Avatar URL is required' });
    }
    
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: { 'profile.avatar': avatarUrl } },
      { new: true }
    ).select('-password');
    
    res.json({ success: true, user });
  } catch (error) {
    console.error('Update profile picture error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route PUT /api/profile/change-password
// @desc Change password
router.put('/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const bcrypt = require('bcryptjs');
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Check current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    
    // @route GET /api/profile/industry-data
// @desc Get industry data for a user (public for testing)
router.get('/industry-data/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const user = await User.findOne({ email }).select('profile');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({
      success: true,
      industry: user.profile?.industry || '',
      stage: user.profile?.stage || '',
      fundingNeeded: user.profile?.fundingNeeded || 0
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});
    // Update password
    user.password = newPassword;
    await user.save();
    
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;