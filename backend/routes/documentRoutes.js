const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const axios = require('axios');
const {
  uploadDocument,
  getMyDocuments,
  getDocumentById,
  signDocument,
  deleteDocument,
  updateStatus,
  upload
} = require('../controllers/documentController');

// All routes require authentication
router.use(authMiddleware);

// Document CRUD
router.post('/upload', upload.single('file'), uploadDocument);
router.get('/', getMyDocuments);
router.get('/:id', getDocumentById);
router.delete('/:id', deleteDocument);

// Document actions
router.post('/:id/sign', signDocument);
router.put('/:id/status', updateStatus);

// ✅ Proxy to view document (accept token from query string for iframe)
router.get('/view/:id', async (req, res) => {
  try {
    // Get token from header or query string
    let token = req.headers['x-auth-token'];
    if (!token && req.query.token) {
      token = req.query.token;
    }
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }
    
    // Verify token
    const jwt = require('jsonwebtoken');
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ message: 'Invalid token' });
    }
    
    const Document = require('../models/Document');
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    
    // Check authorization
    if (document.uploadedBy.toString() !== decoded.userId && 
        document.uploadedTo?.toString() !== decoded.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    console.log('✅ Authorized, fetching document from Cloudinary');
    
    // Fetch file from Cloudinary and stream it
    const response = await axios({
      method: 'get',
      url: document.fileUrl,
      responseType: 'stream',
      headers: {
        'User-Agent': 'Mozilla/5.0'
      }
    });
    
    res.setHeader('Content-Type', response.headers['content-type']);
    res.setHeader('Content-Disposition', `inline; filename="${document.title}.pdf"`);
    response.data.pipe(res);
    
  } catch (error) {
    console.error('Proxy view error:', error.message);
    res.status(500).json({ message: 'Error fetching document', error: error.message });
  }
});

module.exports = router;