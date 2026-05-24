const Document = require('../models/Document');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinary');
const { createNotification } = require('../utils/notifications');
const multer = require('multer');

// Configure multer for file upload
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'), false);
    }
  }
});

// @route POST /api/documents/upload
const uploadDocument = async (req, res) => {
  try {
    console.log('=== UPLOAD STARTED ===');
    console.log('File:', req.file ? req.file.originalname : 'No file');
    
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    const { title, description, uploadedTo } = req.body;
    
    console.log('Uploading to Cloudinary...');
    const result = await uploadToCloudinary(req.file.buffer);
    console.log('Cloudinary upload success:', result.secure_url);
    
    const document = new Document({
      title: title || req.file.originalname,
      description: description || '',
      fileUrl: result.secure_url,
      fileType: result.format,
      uploadedBy: req.user.userId,
      uploadedTo: uploadedTo || null,
      metadata: {
        size: req.file.size,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype
      },
      status: 'pending'
    });
    
    await document.save();
    await document.populate('uploadedBy', 'name email role');
    
    // Send notification to recipient if specified
    if (uploadedTo) {
      await createNotification(
        uploadedTo,
        req.user.userId,
        'document',
        'Document Shared',
        `${req.user.name} shared a document "${document.title}" with you`,
        { documentId: document._id }
      );
    }
    
    res.status(201).json({
      success: true,
      document
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @route GET /api/documents
const getMyDocuments = async (req, res) => {
  try {
    const documents = await Document.find({
      $or: [
        { uploadedBy: req.user.userId },
        { uploadedTo: req.user.userId }
      ]
    })
    .populate('uploadedBy', 'name email')
    .populate('uploadedTo', 'name email')
    .populate('signature.signedBy', 'name email')
    .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      documents
    });
  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route GET /api/documents/:id
const getDocumentById = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('uploadedBy', 'name email')
      .populate('uploadedTo', 'name email')
      .populate('signature.signedBy', 'name email');
    
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    
    // Check authorization
    if (document.uploadedBy._id.toString() !== req.user.userId && 
        document.uploadedTo?._id.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    res.json({
      success: true,
      document
    });
  } catch (error) {
    console.error('Get document error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route POST /api/documents/:id/sign
const signDocument = async (req, res) => {
  try {
    const { signatureImage } = req.body;
    
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    
    // Only recipient can sign
    if (document.uploadedTo?.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Only recipient can sign this document' });
    }
    
    // Store previous status for notification
    const wasNotSigned = document.status !== 'approved';
    
    document.signature = {
      signedBy: req.user.userId,
      signatureImage: signatureImage,
      signedAt: new Date(),
      status: 'signed'
    };
    document.status = 'approved';
    
    await document.save();
    await document.populate('signature.signedBy', 'name email');
    
    // Send notification to uploader when document is signed
    if (wasNotSigned) {
      await createNotification(
        document.uploadedBy.toString(),
        req.user.userId,
        'document',
        'Document Signed',
        `${req.user.name} has signed your document "${document.title}"`,
        { documentId: document._id }
      );
    }
    
    res.json({
      success: true,
      document
    });
  } catch (error) {
    console.error('Sign document error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route DELETE /api/documents/:id
const deleteDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    
    // Only uploader can delete
    if (document.uploadedBy.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Only uploader can delete' });
    }
    
    // Extract public ID from Cloudinary URL and delete
    const publicId = document.fileUrl.split('/').slice(-2).join('/').split('.')[0];
    await deleteFromCloudinary(`nexus-documents/${publicId}`);
    
    await document.deleteOne();
    
    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route PUT /api/documents/:id/status
const updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    
    document.status = status;
    await document.save();
    
    res.json({
      success: true,
      document
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ❌ REMOVED - These lines were causing error (top-level await)
// const { sendDocumentSignedEmail } = require('../utils/emailService');
// const uploader = await User.findById(document.uploadedBy);
// await sendDocumentSignedEmail(uploader.email, uploader.name, req.user.name, document.title);

// Export all functions
module.exports = { 
  upload,
  uploadDocument, 
  getMyDocuments, 
  getDocumentById, 
  signDocument, 
  deleteDocument, 
  updateStatus 
};