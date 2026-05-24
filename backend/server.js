const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const socketIo = require('socket.io');

dotenv.config();

const app = express();

// Middleware - ORDER MATTERS
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'Nexus Backend is running with Socket.IO & Twilio!' });
});

// Database connection
mongoose.set('strictQuery', true);
mongoose.connect(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 60000,
  connectTimeoutMS: 60000,
})
.then(() => console.log('✅ MongoDB connected successfully'))
.catch(err => console.log('❌ MongoDB connection error:', err));

// Serve static files for voice messages
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));  

// ========== ROUTES ==========
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const meetingRoutes = require('./routes/meetingRoutes');
const videoRoutes = require('./routes/videoRoutes');
const userRoutes = require('./routes/userRoutes');
const messageRoutes = require('./routes/messageRoutes');
const documentRoutes = require('./routes/documentRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const connectionRoutes = require('./routes/connectionRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const matchmakingRoutes = require('./routes/matchmakingRoutes');
const investorRoutes = require('./routes/investor');



app.use('/api/documents', documentRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/video', videoRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/payments', paymentRoutes);  // ✅ Only once
app.use('/api/connections', connectionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/matchmaking', matchmakingRoutes);
app.use('/api/investor', investorRoutes);



// Create HTTP server for Socket.IO
const server = http.createServer(app);

// Socket.IO setup
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:3000"],
    credentials: true,
    methods: ["GET", "POST"]
  }
});

// Store online users
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log('🟢 New client connected:', socket.id);

  socket.on('user-online', (userId) => {
    onlineUsers.set(userId, socket.id);
    io.emit('user-status', { userId, status: 'online' });
    console.log(`✅ User ${userId} is online`);
  });

  socket.on('join-room', (userId) => {
    socket.join(userId);
    console.log(`📌 User ${userId} joined their room`);
  });

  socket.on('send-message', async (data) => {
    const { senderId, receiverId, message, senderName } = data;
    
    const Message = require('./models/Message');
    const newMessage = new Message({
      sender: senderId,
      receiver: receiverId,
      message: message
    });
    await newMessage.save();
    await newMessage.populate('sender receiver', 'name email role');
    
    const receiverSocketId = onlineUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('new-message', {
        ...newMessage.toObject(),
        senderName
      });
    }
    
    socket.emit('message-sent', newMessage);
  });

  socket.on('typing', (data) => {
    const { receiverId, senderName } = data;
    const receiverSocketId = onlineUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('user-typing', { senderName });
    }
  });

  socket.on('stop-typing', (data) => {
    const { receiverId } = data;
    const receiverSocketId = onlineUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('user-stopped-typing');
    }
  });

  socket.on('disconnect', () => {
    let disconnectedUserId = null;
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        disconnectedUserId = userId;
        onlineUsers.delete(userId);
        break;
      }
    }
    if (disconnectedUserId) {
      io.emit('user-status', { userId: disconnectedUserId, status: 'offline' });
    }
    console.log('🔴 Client disconnected:', socket.id);
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

const PORT = process.env.PORT || 5001;

server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📹 Twilio Video ready - use /api/video/token`);
  console.log(`💬 Socket.IO ready for real-time chat`);
});