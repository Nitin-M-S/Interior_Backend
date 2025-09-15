const express = require('express');
const multer = require('multer');
const { authenticate, authorize } = require('../middleware/auth');
const fs = require('fs'); // for CommonJS

const {
	// Client-facing endpoints
	getAllCategories,
	getCategoryById,
	getCategoryStats,

	// Admin/Platform management
	createCategory,
	updateCategory,
	deleteCategory,

	// Consolidated utility endpoint
	getCategoriesForDropdown,

	// Vendor-specific endpoints
	getVendorAvailableCategories,
	createVendorCategory,
	updateVendorCategory,
	deleteVendorCategory,
	getVendorSelectedCategories,
	updateVendorSelectedCategories,
} = require('../controllers/categoryController');

const router = express.Router();
const ensureUploadDir = (dir) => {
	if (!fs.existsSync(dir)) {
		fs.mkdirSync(dir, { recursive: true });
	}
};
// Multer configuration
const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		const uploadDir = 'uploads/temp';
		ensureUploadDir(uploadDir);
		cb(null, uploadDir);
	},
	filename: (req, file, cb) => {
		const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
		cb(null, `category-${uniqueSuffix}-${file.originalname}`);
	},
});

const fileFilter = (req, file, cb) => {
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
		fileSize: 5 * 1024 * 1024,
	},
});

const handleMulterError = (err, req, res, next) => {
	if (err instanceof multer.MulterError) {
		if (err.code === 'LIMIT_FILE_SIZE') {
			return res.status(400).json({
				success: false,
				message: 'File too large. Maximum size is 5MB.',
			});
		}
	}
	if (err) {
		return res.status(400).json({
			success: false,
			message: err.message,
		});
	}
	next();
};

// ===== SPECIFIC ROUTES FIRST =====

// ===== UTILITY ROUTES =====
router.get('/util/dropdown', getCategoriesForDropdown);

// ===== VENDOR-SPECIFIC ROUTES =====
router.get(
	'/vendor/available',
	authenticate,
	authorize('vendor'),
	getVendorAvailableCategories
);
router.get(
	'/vendor/selected',
	authenticate,
	authorize('vendor'),
	getVendorSelectedCategories
);
router.put(
	'/vendor/selected',
	authenticate,
	authorize('vendor'),
	updateVendorSelectedCategories
); // ✅ FIXED: Removed duplicate
router.post(
	'/vendor/create',
	authenticate,
	authorize('vendor'),
	upload.single('image'),
	handleMulterError,
	createVendorCategory
);
router.put(
	'/vendor/:id',
	authenticate,
	authorize('vendor'),
	upload.single('image'),
	handleMulterError,
	updateVendorCategory
);
router.delete(
	'/vendor/:id',
	authenticate,
	authorize('vendor'),
	deleteVendorCategory
);

// ===== CLIENT-FACING ROUTES =====
router.get('/stats', getCategoryStats);
router.get('/', getAllCategories);

// ===== ADMIN/PLATFORM MANAGEMENT ROUTES =====
router.post(
	'/',
	authenticate,
	authorize('admin'),
	upload.single('image'),
	handleMulterError,
	createCategory
);
router.put(
	'/:id',
	authenticate,
	authorize('admin'),
	upload.single('image'),
	handleMulterError,
	updateCategory
);
router.delete('/:id', authenticate, authorize('admin'), deleteCategory);

// ===== PARAMETERIZED ROUTES LAST =====
router.get('/:id', getCategoryById);

module.exports = router;
