const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  sendConnectionRequest,
  acceptConnection,
  rejectConnection,
  getMyConnections,
  getPendingRequests
} = require('../controllers/connectionController');

router.use(authMiddleware);

router.post('/send', sendConnectionRequest);
router.put('/accept/:connectionId', acceptConnection);
router.put('/reject/:connectionId', rejectConnection);
router.get('/my-connections', getMyConnections);
router.get('/pending', getPendingRequests);

module.exports = router;