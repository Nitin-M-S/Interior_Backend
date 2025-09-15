const { verifyFirebaseToken } = require('../config/firebase');
const { admin } = require('../config/firebase');
const User = require('../models/User');
const Admin = require('../models/Admin');
const Vendor = require('../models/Vendor');
const authenticate = async (req, res, next) => {
	try {
		const token = req.header('Authorization')?.replace('Bearer ', '');

		if (!token) {
			return res.status(401).json({
				success: false,
				message: 'Access denied. No token provided.',
			});
		}

		const decodedToken = await admin.auth().verifyIdToken(token);
		let user = await User.findOne({ firebaseUid: decodedToken.uid });

		if (!user) {
			user = await Admin.findOne({ firebaseUid: decodedToken.uid });
		}
		if (!user) {
			user = await Vendor.findOne({ firebaseUid: decodedToken.uid });
		}
		if (!user) {
			return res.status(401).json({
				success: false,
				message: 'User not found.',
			});
		}

		req.user = { ...decodedToken, role: user.role };
		req.userProfile = user;
		next();
	} catch (error) {
		res.status(401).json({
			success: false,
			message: 'Invalid token.',
		});
	}
};

const isAdmin = (req, res, next) => {
	if (req.user.role !== 'admin') {
		return res.status(403).json({
			success: false,
			message: 'Access denied. Admin role required.',
		});
	}
	next();
};

const isVendor = (req, res, next) => {
	if (req.user.role !== 'vendor') {
		return res.status(403).json({
			success: false,
			message: 'Access denied. Vendor role required.',
		});
	}
	next();
};
const authorize = (...roles) => {
	return async (req, res, next) => {
		try {
			// Get user from database to check role
			let user = await User.findOne({ firebaseUid: req.user.uid });

			if (!user) {
				user = await Admin.findOne({ firebaseUid: req.user.uid });
			}
			if (!user) {
				user = await Vendor.findOne({ firebaseUid: req.user.uid });
			}

			if (!user) {
				return res.status(404).json({
					success: false,
					message: 'User not found',
				});
			}

			if (!roles.includes(user.role)) {
				return res.status(403).json({
					success: false,
					message: 'Access denied',
				});
			}
			req.userProfile = user;
			next();
		} catch (error) {
			return res.status(500).json({ message: 'Server error' });
		}
	};
};

const checkVendorOwnership = async (req, res, next) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });

		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		req.vendor = vendor;
		next();
	} catch (error) {
		return res.status(500).json({ message: 'Server error' });
	}
};

module.exports = {
	authenticate,
	authorize,
	checkVendorOwnership,
	isAdmin,
	isVendor,
};
