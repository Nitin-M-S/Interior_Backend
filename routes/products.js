const express = require('express');
const multer = require('multer');
const fs = require('fs');
const {
	createProduct,
	getAllProducts,
	getProductById,
	updateProduct,
	deleteProduct,
	getVendorProducts,
	getProductCategories,
	getVendorDashboardStats,
	getCategories,
	getMyTopProducts,
	toggleProductStatus,
	getProductAnalytics,
	bulkUpdateProducts,
} = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');
const {
	validateProduct,
	handleValidationErrors,
	validateProductUpdate,
} = require('../middleware/validation');
const {
	preprocessProductFormData,
} = require('../middleware/preprocessFormData');

const router = express.Router();

const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		const uploadDir = "uploads/products";
		if (!fs.existsSync(uploadDir)) {
			fs.mkdirSync(uploadDir, { recursive: true });
		}
		cb(null, uploadDir);
	},
	filename: (req, file, cb) => {
		const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
		cb(null, `product-${uniqueSuffix}-${file.originalname}`);
	},
});

// ✅ Multer setup with conditional limits
const upload = multer({
	storage,
	limits: {
		// Set a hard upper bound for *any* file (100MB)
		fileSize: 100 * 1024 * 1024,
	},
	fileFilter: (req, file, cb) => {
		if (file.mimetype.startsWith("image/")) {
			// ✅ Images → enforce 5MB max
			if (file.size > 5 * 1024 * 1024) {
				return cb(new Error("Image files must be under 5MB"), false);
			}
			cb(null, true);
		} else if (file.mimetype.startsWith("video/")) {
			// ✅ Videos → enforce 100MB max
			if (file.size > 100 * 1024 * 1024) {
				return cb(new Error("Video files must be under 100MB"), false);
			}
			cb(null, true);
		} else {
			cb(new Error("Only image and video files are allowed"), false);
		}
	},
});

// ✅ GET routes (unchanged)
router.get('/categories', getCategories);
router.get('/product-categories', getProductCategories);
router.get('/', getAllProducts);
router.get('/:id', getProductById);

router.get(
	'/vendor/my-products',
	authenticate,
	authorize('vendor'),
	getVendorProducts
);

router.get(
	'/vendor/top-products',
	authenticate,
	authorize('vendor'),
	getMyTopProducts
);

router.get(
	'/vendor/dashboard-stats',
	authenticate,
	authorize('vendor'),
	getVendorDashboardStats
);

router.get(
	'/:id/analytics',
	authenticate,
	authorize('vendor'),
	getProductAnalytics
);

router.post(
	'/',
	authenticate,
	authorize('vendor'),
	upload.fields([
		{ name: 'thumbnail', maxCount: 1 },
		{ name: 'gallery', maxCount: 10 },
	]),
	preprocessProductFormData,
	validateProduct,
	handleValidationErrors,
	createProduct
);

// ✅ Other routes (unchanged)
router.patch(
	'/:id/toggle-status',
	authenticate,
	authorize('vendor'),
	toggleProductStatus
);

router.put(
	'/bulk-update',
	authenticate,
	authorize('vendor'),
	bulkUpdateProducts
);

router.put(
	'/:id',
	authenticate,
	authorize('vendor'),
	upload.fields([
		{ name: 'thumbnail', maxCount: 1 },
		{ name: 'gallery', maxCount: 10 },
	]),
	preprocessProductFormData,
	validateProductUpdate,
	handleValidationErrors,
	updateProduct
);

router.delete('/:id', authenticate, authorize('vendor'), deleteProduct);

module.exports = router;
