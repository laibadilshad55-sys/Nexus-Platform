const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');

async function updateProfile() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    // Update laiba's profile
    const user = await User.findOneAndUpdate(
      { email: 'laiba@example.com' },
      { 
        $set: { 
          'profile.industry': 'FinTech',
          'profile.stage': 'Seed',
          'profile.fundingNeeded': 500000
        } 
      },
      { new: true }
    );
    
    if (user) {
      console.log('✅ Profile updated successfully!');
      console.log('Industry:', user.profile?.industry);
      console.log('Stage:', user.profile?.stage);
      console.log('Funding Needed:', user.profile?.fundingNeeded);
    } else {
      console.log('❌ User not found');
    }
    
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    
  } catch (error) {
    console.error('Error:', error);
  }
}

updateProfile();
