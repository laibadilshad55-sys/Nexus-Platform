const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['investor', 'entrepreneur'],
    default: 'entrepreneur'
  },
  profile: {
    bio: { type: String, default: '' },
    company: { type: String, default: '' },
    location: { type: String, default: '' },
    avatar: { type: String, default: '' },
    industry: { type: String, default: '' },
    stage: { type: String, default: '' },
    fundingNeeded: { type: Number, default: 0 },
    investmentHistory: { type: [String], default: [] },
    preferences: {
      industry: { type: [String], default: [] },
      minInvestment: { type: Number, default: 0 },
      maxInvestment: { type: Number, default: 0 }
    }
  },
  wallet: {
    balance: { type: Number, default: 0 },
    pendingWithdrawals: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' }]
  }
}, {
  timestamps: true
});

// ✅ FIXED: No 'next' parameter - async function only
userSchema.pre('save', async function() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

// ✅ Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);