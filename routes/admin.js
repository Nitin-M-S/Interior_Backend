// routes/admin.js - COMPLETE MERGED ADMIN ROUTES
const express = require('express');
const router = express.Router();
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const Vendor = require('../models/Vendor'); // ✅ ADDED: Missing import
const fs = require('fs')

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

const {
	getDashboardStats,
	getAdminStats,
	getAllVendors,
	getPendingVendors,
	updateVendorStatus,
	createVendor,
	getVendorById,
	getVendorCategories,
	updateVendorCategories,
	manageUsers,
	getAllUsers,
	getUserById,
	updateCategory,
	adminGetCategoriesWithVendor,
	updateUserStatus,
	adminCreateVendor,
	adminCreateProduct,
	adminGetAllProducts,
	adminGetProductById,
	adminUpdateProduct,
	adminDeleteProduct,
	adminUpdateProductStatus,
	adminGetProductStats,
	getAllTags,
	addTag,
	getTagStats,
	bulkTagOperations,
	adminDeleteCategory,
	adminCreateCategory,
	updateVendor,
	deleteVendor,
} = require('../controllers/adminController');

// ============= ADMIN AUTHENTICATION MIDDLEWARE =============
const adminAuth = async (req, res, next) => {
	try {
		const token = req.header('Authorization')?.replace('Bearer ', '');
		if (!token) {
			return res.status(401).json({
				success: false,
				message: 'No token provided',
			});
		}

		const decoded = jwt.verify(
			token,
			process.env.JWT_SECRET || 'your-secret-key'
		);

		if (decoded.type !== 'admin') {
			return res.status(401).json({
				success: false,
				message: 'Invalid token type',
			});
		}

		const admin = await Admin.findById(decoded.id);
		if (!admin || !admin.isActive) {
			return res.status(401).json({
				success: false,
				message: 'Admin not found or inactive',
			});
		}

		req.admin = admin;
		req.user = { uid: admin._id, type: 'admin' }; // For compatibility
		next();
	} catch (error) {
		console.error('Admin auth error:', error);
		res.status(401).json({
			success: false,
			message: 'Invalid token',
		});
	}
};

// ============= AUTHENTICATION ROUTES =============
router.post('/login', async (req, res) => {
	try {
		console.log('🔐 Admin login attempt (MongoDB only):', req.body.email);

		const { email, password } = req.body;

		if (!email || !password) {
			return res.status(400).json({
				success: false,
				message: 'Email and password are required',
			});
		}

		const admin = await Admin.findOne({
			email: email.toLowerCase(),
			isActive: true,
		});

		if (!admin) {
			return res.status(401).json({
				success: false,
				message: 'Invalid credentials',
			});
		}

		const isPasswordValid = await admin.comparePassword(password);
		if (!isPasswordValid) {
			return res.status(401).json({
				success: false,
				message: 'Invalid credentials',
			});
		}

		admin.lastLogin = new Date();
		await admin.save();

		const token = jwt.sign(
			{
				id: admin._id,
				email: admin.email,
				role: admin.role,
				type: 'admin',
			},
			process.env.JWT_SECRET || 'your-secret-key',
			{ expiresIn: '24h' }
		);

		console.log('✅ Admin authenticated successfully (MongoDB only)');

		res.json({
			success: true,
			message: 'Admin logged in successfully',
			token,
			admin: {
				id: admin._id,
				name: admin.name,
				email: admin.email,
				role: admin.role,
				permissions: admin.permissions || [],
				lastLogin: admin.lastLogin,
			},
		});
	} catch (error) {
		console.error('❌ Admin login error:', error);
		res.status(500).json({
			success: false,
			message: 'Internal server error',
		});
	}
});

router.post('/logout', (req, res) => {
	res.json({
		success: true,
		message: 'Admin logged out successfully',
	});
});

router.get('/validate', adminAuth, async (req, res) => {
	try {
		res.json({
			success: true,
			admin: {
				id: req.admin._id,
				name: req.admin.name,
				email: req.admin.email,
				role: req.admin.role,
				permissions: req.admin.permissions || [],
				lastLogin: req.admin.lastLogin,
			},
		});
	} catch (error) {
		console.error('❌ Admin validation error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to validate session',
		});
	}
});

// ============= DASHBOARD ROUTES =============
router.get('/dashboard/stats', adminAuth, getDashboardStats);
router.get('/stats', adminAuth, getAdminStats);

// ============= PRODUCT MANAGEMENT ROUTES =============
router.get('/products', adminAuth, adminGetAllProducts);
router.get('/products/stats', adminAuth, adminGetProductStats);
router.get('/products/:productId', adminAuth, adminGetProductById);
router.post(
	'/products',
	adminAuth,
	upload.fields([
		{ name: 'thumbnail', maxCount: 1 },
		{ name: 'gallery', maxCount: 10 },
	]),
	adminCreateProduct
);

router.put(
	'/products/:productId',
	adminAuth,
	upload.fields([
		{ name: 'thumbnail', maxCount: 1 },
		{ name: 'gallery', maxCount: 10 },
	]),
	adminUpdateProduct
);
router.delete('/products/:productId', adminAuth, adminDeleteProduct);
router.put('/products/:productId/status', adminAuth, adminUpdateProductStatus);

// ============= CATEGORY MANAGEMENT ROUTES =============
router.get('/categories-with-vendor', adminAuth, adminGetCategoriesWithVendor);
router.put(
	'/categories/:categoryId',
	adminAuth,
	upload.single('image'),
	updateCategory
);
router.post(
	'/categories',
	adminAuth,
	upload.single('image'),
	adminCreateCategory
);
// ============= VENDOR MANAGEMENT ROUTES =============
router.get('/vendors', adminAuth, getAllVendors);
router.get('/vendors/pending', adminAuth, getPendingVendors);

// ✅ FIXED: Single vendor creation route with file upload support
router.post(
	'/vendors',
	adminAuth,
	upload.fields([
		{ name: 'profileImage', maxCount: 1 },
		{ name: 'coverImage', maxCount: 1 },
	]),
	adminCreateVendor
);
router.delete('/categories/:categoryId', adminAuth, adminDeleteCategory);
router.get('/tags', adminAuth, getAllTags);
router.post('/tags', adminAuth, addTag);
router.get('/tags/:tagName/stats', adminAuth, getTagStats);
router.post('/tags/bulk', adminAuth, bulkTagOperations);

router.get('/vendors/:vendorId', adminAuth, getVendorById);
router.put('/vendors/:vendorId', adminAuth, updateVendor);
router.put('/vendors/:vendorId/status', adminAuth, updateVendorStatus);
router.delete('/vendors/:vendorId', adminAuth, deleteVendor);

// ============= VENDOR CATEGORY MANAGEMENT ROUTES =============
router.get('/vendors/:vendorId/categories', adminAuth, getVendorCategories);
router.put('/vendors/:vendorId/categories', adminAuth, updateVendorCategories);

// ============= USER MANAGEMENT ROUTES =============
router.get('/users', adminAuth, getAllUsers);
router.get('/users/manage', adminAuth, manageUsers); // Legacy route

router.get('/users/:userId', adminAuth, getUserById);
router.put('/users/:userId/status', adminAuth, updateUserStatus);

module.exports = router;
