const express = require('express');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const {
	getAllVendors,
	updateVendorStatus,
	createVendor,
	getVendorById,
	getVendorCategories,
	updateVendorCategories,
	getAdminStats,
} = require('../controllers/adminVendorController');

const router = express.Router();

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
		next();
	} catch (error) {
		res.status(401).json({
			success: false,
			message: 'Invalid token',
		});
	}
};

router.post('/login', async (req, res) => {
	try {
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
		console.error('Admin login error:', error);
		res.status(500).json({
			success: false,
			message: 'Internal server error',
		});
	}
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
		res.status(500).json({
			success: false,
			message: 'Failed to validate session',
		});
	}
});

router.get('/stats', adminAuth, getAdminStats);

router.get('/vendors', adminAuth, getAllVendors);
router.post('/vendors', adminAuth, createVendor);
router.get('/vendors/:vendorId', adminAuth, getVendorById);
router.put('/vendors/:vendorId/status', adminAuth, updateVendorStatus);
router.get('/vendors/:vendorId/categories', adminAuth, getVendorCategories);
router.put('/vendors/:vendorId/categories', adminAuth, updateVendorCategories);

module.exports = router;
