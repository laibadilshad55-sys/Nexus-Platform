const Message = require('../models/Message');
const User = require('../models/User');
const { createNotification } = require('../utils/notifications');

// Send text message
const sendMessage = async (req, res) => {
  try {
    const { receiverId, message, type } = req.body;
    const newMessage = new Message({
      sender: req.user.userId,
      receiver: receiverId,
      message: message,
      type: type || 'text'
    });
    await newMessage.save();
    await newMessage.populate('sender receiver', 'name email role profile.avatar');
    
    await createNotification(
      receiverId,
      req.user.userId,
      'message',
      'New Message',
      `sent you a message`,
      { messageId: newMessage._id }
    );
    
    res.json({ success: true, message: newMessage });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Send voice message - base64 only, no file upload
const sendVoiceMessage = async (req, res) => {
  try {
    const { receiverId, duration, audio } = req.body;
    
    if (!audio) {
      return res.status(400).json({ message: 'No audio provided' });
    }

    // Validate it is a base64 data URI
    if (!audio.startsWith('data:audio')) {
      return res.status(400).json({ message: 'Invalid audio format' });
    }
    
    const newMessage = new Message({
      sender: req.user.userId,
      receiver: receiverId,
      message: '🎤 Voice message',
      type: 'voice',
      voiceUrl: audio,
      duration: parseInt(duration) || 0
    });
    
    await newMessage.save();
    await newMessage.populate('sender receiver', 'name email role profile.avatar');
    
    await createNotification(
      receiverId,
      req.user.userId,
      'message',
      'New Voice Message',
      `sent you a voice message`,
      { messageId: newMessage._id }
    );
    
    return res.json({ success: true, message: newMessage });
  } catch (error) {
    console.error('Send voice error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get conversations list
const getConversations = async (req, res) => {
  try {
    const allMessages = await Message.find({
      $or: [{ sender: req.user.userId }, { receiver: req.user.userId }]
    }).sort({ createdAt: -1 });
    
    const userIds = new Set();
    allMessages.forEach(msg => {
      if (msg.sender.toString() !== req.user.userId) userIds.add(msg.sender.toString());
      if (msg.receiver.toString() !== req.user.userId) userIds.add(msg.receiver.toString());
    });
    
    const users = await User.find({ _id: { $in: [...userIds] } })
      .select('name email role profile.avatar');
    
    const conversations = await Promise.all(users.map(async (user) => {
      const lastMessage = await Message.findOne({
        $or: [
          { sender: req.user.userId, receiver: user._id },
          { sender: user._id, receiver: req.user.userId }
        ]
      }).sort({ createdAt: -1 }).populate('sender receiver', 'name');
      
      const unreadCount = await Message.countDocuments({
        sender: user._id,
        receiver: req.user.userId,
        read: false
      });
      
      return {
        user,
        lastMessage: lastMessage?.message || '',
        lastMessageTime: lastMessage?.createdAt || null,
        lastMessageSender: lastMessage?.sender?.name || '',
        unreadCount
      };
    }));
    
    conversations.sort((a, b) => {
      if (!a.lastMessageTime) return 1;
      if (!b.lastMessageTime) return -1;
      return new Date(b.lastMessageTime) - new Date(a.lastMessageTime);
    });
    
    res.json({ success: true, conversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get chat between two users
const getChat = async (req, res) => {
  try {
    const { userId } = req.params;
    const messages = await Message.find({
      $or: [
        { sender: req.user.userId, receiver: userId },
        { sender: userId, receiver: req.user.userId }
      ]
    }).sort({ createdAt: 1 }).populate('sender receiver', 'name email role profile.avatar');
    
    await Message.updateMany(
      { sender: userId, receiver: req.user.userId, read: false },
      { read: true, readAt: new Date() }
    );
    
    res.json({ success: true, messages });
  } catch (error) {
    console.error('Get chat error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Dummy upload object so messageRoutes.js doesnt break
const multer = require('multer');
const upload = multer();

// Dummy serveVoiceFile kept for route compatibility
const serveVoiceFile = (req, res) => {
  res.status(404).json({ message: 'File-based voice messages are no longer supported' });
};

module.exports = { 
  upload,
  sendMessage, 
  sendVoiceMessage, 
  getConversations, 
  getChat,
  serveVoiceFile
};