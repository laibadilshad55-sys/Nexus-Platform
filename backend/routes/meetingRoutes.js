const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { proposeMeeting, acceptMeeting, getMyMeetings } = require('../controllers/meetingController');

router.post('/', authMiddleware, proposeMeeting);
router.put('/:id/accept', authMiddleware, acceptMeeting);
router.get('/my-meetings', authMiddleware, getMyMeetings);

module.exports = router;