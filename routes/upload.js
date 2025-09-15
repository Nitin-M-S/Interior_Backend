const express = require('express');
const {
	upload,
	uploadImage,
	uploadDocument,
	deleteFile,
} = require('../controllers/uploadController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Image upload route
router.post('/image', authenticate, upload.single('image'), uploadImage);

// Document upload route
router.post(
	'/document',
	authenticate,
	upload.single('document'),
	uploadDocument
);

// Delete file route
router.delete('/delete', authenticate, deleteFile);

module.exports = router;
