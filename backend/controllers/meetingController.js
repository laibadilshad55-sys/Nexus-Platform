const Meeting = require('../models/Meeting');

// Propose a meeting
exports.proposeMeeting = async (req, res) => {
  try {
    const { title, description, proposedTo, proposedTime } = req.body;
    const meeting = new Meeting({
      title,
      description,
      proposedBy: req.user.userId,
      proposedTo,
      proposedTime
    });
    await meeting.save();
    res.status(201).json({ success: true, meeting });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Accept meeting
exports.acceptMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    
    meeting.status = 'accepted';
    await meeting.save();
    res.json({ success: true, meeting });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Get meetings for logged-in user
exports.getMyMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find({
      $or: [{ proposedBy: req.user.userId }, { proposedTo: req.user.userId }]
    }).populate('proposedBy proposedTo', 'name email');
    res.json({ success: true, meetings });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};