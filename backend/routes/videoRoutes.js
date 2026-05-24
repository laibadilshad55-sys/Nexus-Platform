const express = require('express');
const router = express.Router();
const twilio = require('twilio');
const authMiddleware = require('../middleware/authMiddleware');

// Twilio Access Token generate karne ke liye
router.post('/token', authMiddleware, async (req, res) => {
  try {
    const { roomName } = req.body;
    const identity = req.user.userId; // User ID as identity
    
    const AccessToken = twilio.jwt.AccessToken;
    const VideoGrant = AccessToken.VideoGrant;
    
    // Check if credentials exist
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_API_KEY_SID || !process.env.TWILIO_API_KEY_SECRET) {
      return res.status(500).json({ 
        success: false, 
        message: 'Twilio credentials not configured' 
      });
    }
    
    // Create access token
    const token = new AccessToken(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_API_KEY_SID,
      process.env.TWILIO_API_KEY_SECRET,
      { identity: identity }
    );
    
    // Add video grant for the specific room
    const videoGrant = new VideoGrant({ room: roomName });
    token.addGrant(videoGrant);
    
    res.json({ 
      success: true, 
      token: token.toJwt(),
      identity: identity,
      roomName: roomName
    });
  } catch (error) {
    console.error('Token generation error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to generate token',
      error: error.message 
    });
  }
});

// Create or get room info
router.post('/room', authMiddleware, async (req, res) => {
  try {
    const { roomName } = req.body;
    const client = twilio(
      process.env.TWILIO_API_KEY_SID,
      process.env.TWILIO_API_KEY_SECRET,
      { accountSid: process.env.TWILIO_ACCOUNT_SID }
    );
    
    try {
      // Check if room exists
      const room = await client.video.rooms(roomName).fetch();
      res.json({ success: true, roomExists: true, room });
    } catch (error) {
      if (error.code === 20404) {
        // Room doesn't exist
        res.json({ success: true, roomExists: false, message: 'Room not found' });
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error('Room check error:', error);
    res.status(500).json({ success: false, message: 'Failed to check room' });
  }
});

module.exports = router;