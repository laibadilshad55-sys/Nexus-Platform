const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { createPaymentIntent, confirmPayment, getWallet, getTransactions } = require('../controllers/paymentController');

// Check if functions exist
console.log('Payment routes loaded:', { createPaymentIntent, confirmPayment, getWallet, getTransactions });

// All routes require authentication
router.use(authMiddleware);

// Define routes
router.post('/create-payment-intent', createPaymentIntent);
router.post('/confirm', confirmPayment);
router.get('/wallet', getWallet);
router.get('/transactions', getTransactions);

module.exports = router;