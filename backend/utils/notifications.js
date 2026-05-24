const Notification = require('../models/Notification');

const createNotification = async (userId, fromId, type, title, message, data = {}) => {
  try {
    const notification = new Notification({
      userId,
      from: fromId,
      type,
      title,
      message,
      data
    });
    await notification.save();
    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    return null;
  }
};

module.exports = { createNotification };