const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { 
  sendMessage, 
  sendVoiceMessage, 
  getConversations, 
  getChat,
  upload,
  serveVoiceFile
} = require('../controllers/messageController');

router.use(authMiddleware);

// Text message
router.post('/send', sendMessage);

// Voice message with file upload
router.post('/send-voice', upload.single('audio'), sendVoiceMessage);

// Get conversations and chat
router.get('/conversations', getConversations);
router.get('/chat/:userId', getChat);

// Serve voice files (make public)
router.get('/voice/:filename', serveVoiceFile);

module.exports = router;