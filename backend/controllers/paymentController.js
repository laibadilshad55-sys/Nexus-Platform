const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Transaction = require('../models/Transaction');

// Create payment intent
const createPaymentIntent = async (req, res) => {
  try {
    const { amount, currency = 'usd' } = req.body;
    
    if (!amount || amount < 1) {
      return res.status(400).json({ message: 'Invalid amount' });
    }
    
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: currency,
      metadata: {
        userId: req.user.userId,
        type: 'deposit'
      }
    });
    
    // Save transaction as pending
    const transaction = new Transaction({
      userId: req.user.userId,
      amount: amount,
      type: 'deposit',
      status: 'pending',
      stripePaymentIntentId: paymentIntent.id
    });
    await transaction.save();
    
    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      transactionId: transaction._id
    });
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Confirm payment (webhook or manual)
const confirmPayment = async (req, res) => {
  try {
    const { paymentIntentId, transactionId } = req.body;
    
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    if (paymentIntent.status === 'succeeded') {
      const transaction = await Transaction.findByIdAndUpdate(
        transactionId,
        { status: 'completed' },
        { new: true }
      );
      
      // Update user balance
      const User = require('../models/User');
      await User.findByIdAndUpdate(req.user.userId, {
        $inc: { 'wallet.balance': transaction.amount }
      });
      
      res.json({ success: true, transaction });
    } else {
      res.json({ success: false, message: 'Payment not successful' });
    }
  } catch (error) {
    console.error('Confirm payment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get wallet balance
const getWallet = async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user.userId).select('wallet');
    res.json({ success: true, wallet: user.wallet || { balance: 0 } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Get transaction history
const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, transactions });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createPaymentIntent, confirmPayment, getWallet, getTransactions };