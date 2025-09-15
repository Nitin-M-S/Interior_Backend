const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// Configure Cloudinary
cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Configure storage
const storage = new CloudinaryStorage({
	cloudinary,
	params: {
		folder: 'interior-design',
		allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
		transformation: [{ width: 1200, height: 800, crop: 'limit' }],
	},
});

// File filter
const fileFilter = (req, file, cb) => {
	if (file.mimetype.startsWith('image/')) {
		cb(null, true);
	} else {
		cb(new Error('Only image files are allowed'), false);
	}
};

// Configure multer
const upload = multer({
	storage,
	fileFilter,
	limits: {
		fileSize: 5 * 1024 * 1024, // 5MB limit
	},
});

// Handle upload errors
const handleUploadError = (error, req, res, next) => {
	if (error instanceof multer.MulterError) {
		if (error.code === 'LIMIT_FILE_SIZE') {
			return res
				.status(400)
				.json({ message: 'File too large. Maximum size is 5MB.' });
		}
		if (error.code === 'LIMIT_FILE_COUNT') {
			return res
				.status(400)
				.json({ message: 'Too many files. Maximum is 10 files.' });
		}
	}

	if (error.message === 'Only image files are allowed') {
		return res.status(400).json({ message: 'Only image files are allowed' });
	}

	next(error);
};

module.exports = upload;
module.exports.handleUploadError = handleUploadError;
