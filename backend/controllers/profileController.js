const User = require('../models/User');
const mongoose = require('mongoose');

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { industry, stage, fundingNeeded, name, bio, company, location } = req.body;
    
    console.log('📥 Received update request:', { industry, stage, fundingNeeded });
    
    // Direct MongoDB update using native driver
    const db = mongoose.connection.db;
    const usersCollection = db.collection('users');
    
    const updateFields = {};
    if (name !== undefined) updateFields.name = name;
    if (bio !== undefined) updateFields['profile.bio'] = bio;
    if (company !== undefined) updateFields['profile.company'] = company;
    if (location !== undefined) updateFields['profile.location'] = location;
    if (industry !== undefined) updateFields['profile.industry'] = industry;
    if (stage !== undefined) updateFields['profile.stage'] = stage;
    if (fundingNeeded !== undefined) updateFields['profile.fundingNeeded'] = Number(fundingNeeded);
    
    console.log('📝 Update fields:', updateFields);
    
    const result = await usersCollection.updateOne(
      { _id: new mongoose.Types.ObjectId(req.user.userId) },
      { $set: updateFields }
    );
    
    console.log('✅ Update result:', result);
    
    // Fetch updated user
    const updatedUser = await User.findById(req.user.userId).select('-password');
    
    res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('❌ Update error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateProfilePicture = async (req, res) => {
  try {
    const { avatarUrl } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: { 'profile.avatar': avatarUrl } },
      { new: true }
    ).select('-password');
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const bcrypt = require('bcryptjs');
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Current password is incorrect' });
    
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};