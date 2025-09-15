const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		const uploadDir = 'uploads/images';
		// Create directory if it doesn't exist
		if (!fs.existsSync(uploadDir)) {
			fs.mkdirSync(uploadDir, { recursive: true });
		}
		cb(null, uploadDir);
	},
	filename: (req, file, cb) => {
		// Generate unique filename
		const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
		const extension = path.extname(file.originalname);
		cb(null, `image-${uniqueSuffix}${extension}`);
	},
});

const fileFilter = (req, file, cb) => {
	// Check if file is an image
	if (file.mimetype.startsWith('image/')) {
		cb(null, true);
	} else {
		cb(new Error('Only image files are allowed'), false);
	}
};

const upload = multer({
	storage: storage,
	fileFilter: fileFilter,
	limits: {
		fileSize: 5 * 1024 * 1024, // 5MB limit
	},
});

const uploadImage = async (req, res) => {
	try {
		console.log('🔍 UPLOAD: Image upload request received');

		if (!req.file) {
			return res.status(400).json({
				success: false,
				message: 'No image file provided',
			});
		}

		console.log('🔍 UPLOAD: File received:', req.file);

		// Generate URL for the uploaded file
		const imageUrl = `${req.protocol}://${req.get('host')}/uploads/images/${
			req.file.filename
		}`;

		console.log('✅ UPLOAD: Image uploaded successfully:', imageUrl);

		res.status(200).json({
			success: true,
			message: 'Image uploaded successfully',
			url: imageUrl,
			filename: req.file.filename,
			originalName: req.file.originalname,
			size: req.file.size,
		});
	} catch (error) {
		console.error('❌ UPLOAD: Upload error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to upload image',
			error: error.message,
		});
	}
};

const uploadDocument = async (req, res) => {
	try {
		console.log('🔍 UPLOAD: Document upload request received');

		if (!req.file) {
			return res.status(400).json({
				success: false,
				message: 'No document file provided',
			});
		}

		const documentUrl = `${req.protocol}://${req.get(
			'host'
		)}/uploads/documents/${req.file.filename}`;

		res.status(200).json({
			success: true,
			message: 'Document uploaded successfully',
			url: documentUrl,
			filename: req.file.filename,
			originalName: req.file.originalname,
			size: req.file.size,
		});
	} catch (error) {
		console.error('❌ UPLOAD: Document upload error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to upload document',
			error: error.message,
		});
	}
};

const deleteFile = async (req, res) => {
	try {
		const { url } = req.body;

		if (!url) {
			return res.status(400).json({
				success: false,
				message: 'File URL is required',
			});
		}

		// Extract filename from URL
		const filename = path.basename(url);
		const filePath = path.join('uploads', 'images', filename);

		// Check if file exists and delete it
		if (fs.existsSync(filePath)) {
			fs.unlinkSync(filePath);
			console.log('✅ UPLOAD: File deleted:', filename);
		}

		res.status(200).json({
			success: true,
			message: 'File deleted successfully',
		});
	} catch (error) {
		console.error('❌ UPLOAD: Delete error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to delete file',
			error: error.message,
		});
	}
};

module.exports = {
	upload,
	uploadImage,
	uploadDocument,
	deleteFile,
};
