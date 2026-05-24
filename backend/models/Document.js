const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  fileUrl: {
    type: String,
    required: true
  },
  fileType: {
    type: String,
    enum: ['pdf', 'doc', 'docx', 'jpg', 'png'],
    default: 'pdf'
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploadedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  signature: {
    signedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    signatureImage: String,
    signedAt: Date,
    status: {
      type: String,
      enum: ['pending', 'signed', 'rejected'],
      default: 'pending'
    }
  },
  version: {
    type: Number,
    default: 1
  },
  status: {
    type: String,
    enum: ['draft', 'pending', 'approved', 'rejected', 'archived'],
    default: 'draft'
  },
  metadata: {
    size: Number,
    originalName: String,
    mimeType: String
  }
}, {
  timestamps: true
});

// Index for faster queries
documentSchema.index({ uploadedBy: 1, status: 1 });
documentSchema.index({ 'signature.status': 1 });

module.exports = mongoose.model('Document', documentSchema);