const Connection = require('../models/Connection');
const User = require('../models/User');

// Send connection request
const sendConnectionRequest = async (req, res) => {
  try {
    const { toUserId, message } = req.body;
    const fromUserId = req.user.userId;

    if (fromUserId === toUserId) {
      return res.status(400).json({ message: 'Cannot connect to yourself' });
    }

    // Check if user exists
    const toUser = await User.findById(toUserId);
    if (!toUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if connection already exists
    const existingConnection = await Connection.findOne({
      $or: [
        { from: fromUserId, to: toUserId },
        { from: toUserId, to: fromUserId }
      ]
    });

    if (existingConnection) {
      return res.status(400).json({ message: 'Connection request already sent' });
    }

    const connection = new Connection({
      from: fromUserId,
      to: toUserId,
      message: message || '',
      status: 'pending'
    });

    await connection.save();
    await connection.populate('from to', 'name email role');

    res.json({ success: true, connection });
  } catch (error) {
    console.error('Send connection error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Accept connection request
const acceptConnection = async (req, res) => {
  try {
    const { connectionId } = req.params;
    
    const connection = await Connection.findById(connectionId);
    
    if (!connection) {
      return res.status(404).json({ message: 'Connection not found' });
    }
    
    if (connection.to.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    connection.status = 'accepted';
    connection.updatedAt = new Date();
    await connection.save();
    
    res.json({ success: true, connection });
  } catch (error) {
    console.error('Accept connection error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Reject connection request
const rejectConnection = async (req, res) => {
  try {
    const { connectionId } = req.params;
    
    const connection = await Connection.findById(connectionId);
    
    if (!connection) {
      return res.status(404).json({ message: 'Connection not found' });
    }
    
    if (connection.to.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    connection.status = 'rejected';
    connection.updatedAt = new Date();
    await connection.save();
    
    res.json({ success: true, connection });
  } catch (error) {
    console.error('Reject connection error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get my connections
const getMyConnections = async (req, res) => {
  try {
    const connections = await Connection.find({
      $or: [
        { from: req.user.userId, status: 'accepted' },
        { to: req.user.userId, status: 'accepted' }
      ]
    }).populate('from to', 'name email role profile.avatar');
    
    res.json({ success: true, connections });
  } catch (error) {
    console.error('Get connections error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get pending requests
const getPendingRequests = async (req, res) => {
  try {
    const requests = await Connection.find({
      to: req.user.userId,
      status: 'pending'
    }).populate('from', 'name email role profile.avatar');
    
    res.json({ success: true, requests });
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  sendConnectionRequest,
  acceptConnection,
  rejectConnection,
  getMyConnections,
  getPendingRequests
};