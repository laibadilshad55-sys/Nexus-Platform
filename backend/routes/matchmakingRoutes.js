const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { 
  getRecommendationsForEntrepreneur, 
  getRecommendationsForInvestor,
  getMatchScoreBetweenUsers
} = require('../utils/matchmakingService');
const User = require('../models/User');

// Get AI recommendations for current user
router.get('/recommendations', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    let recommendations;
    if (user.role === 'entrepreneur') {
      recommendations = await getRecommendationsForEntrepreneur(req.user.userId);
    } else {
      recommendations = await getRecommendationsForInvestor(req.user.userId);
    }
    
    res.json({ success: true, recommendations });
  } catch (error) {
    console.error('Matchmaking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get match score with specific user
router.get('/score/:userId', authMiddleware, async (req, res) => {
  try {
    const result = await getMatchScoreBetweenUsers(req.user.userId, req.params.userId);
    
    res.json({ 
      success: true, 
      matchScore: result.score,
      matchPercentage: result.matchPercentage,
      reasons: result.reasons,
      details: result.details
    });
  } catch (error) {
    console.error('Score error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;