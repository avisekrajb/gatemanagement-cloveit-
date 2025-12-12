const Document = require('../models/Document');
const Visitor = require('../models/Visitor');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = 'uploads/documents/';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image and PDF files are allowed'));
    }
  }
}).single('document');

// Upload document for visitor
exports.uploadDocument = async (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        error: err.message
      });
    }

    try {
      const { visitorId, documentType, documentNumber } = req.body;
      
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded'
        });
      }

      const visitor = await Visitor.findOne({ visitorId });
      if (!visitor) {
        return res.status(404).json({
          success: false,
          error: 'Visitor not found'
        });
      }

      const document = await Document.create({
        visitor: visitor._id,
        documentType,
        documentNumber,
        documentImage: `/uploads/documents/${req.file.filename}`,
        uploadedBy: req.user.id
      });

      // Check against blacklist (simulated)
      const isBlacklisted = await checkAgainstBlacklist(documentNumber);
      if (isBlacklisted) {
        document.isBlacklisted = true;
        document.blacklistReason = 'Found in blacklist database';
        await document.save();
        
        return res.json({
          success: true,
          document,
          warning: 'Visitor document found in blacklist',
          isBlacklisted: true
        });
      }

      res.status(201).json({
        success: true,
        document,
        message: 'Document uploaded successfully'
      });
    } catch (error) {
      console.error('Error uploading document:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to upload document'
      });
    }
  });
};

// Verify document
exports.verifyDocument = async (req, res) => {
  try {
    const { documentId } = req.params;
    
    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    document.verified = true;
    document.verifiedBy = req.user.id;
    document.verifiedAt = new Date();
    
    await document.save();

    res.json({
      success: true,
      document,
      message: 'Document verified successfully'
    });
  } catch (error) {
    console.error('Error verifying document:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify document'
    });
  }
};

// Check against blacklist (simulated function)
const checkAgainstBlacklist = async (documentNumber) => {
  // In real implementation, query your blacklist database
  // For demo, simulate random check
  const blacklistedNumbers = ['1111111111', '2222222222', '3333333333'];
  return blacklistedNumbers.includes(documentNumber);
};

// Get visitor documents
exports.getVisitorDocuments = async (req, res) => {
  try {
    const { visitorId } = req.params;
    
    const visitor = await Visitor.findOne({ visitorId });
    if (!visitor) {
      return res.status(404).json({
        success: false,
        error: 'Visitor not found'
      });
    }

    const documents = await Document.find({ visitor: visitor._id })
      .populate('verifiedBy', 'name')
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      documents
    });
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch documents'
    });
  }
};