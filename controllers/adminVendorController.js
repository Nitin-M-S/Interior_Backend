// controllers/adminVendorController.js
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Admin = require('../models/Admin');
const admin = require('../config/firebase');

// Get all vendors for admin
const getAllVendors = async (req, res) => {
	try {
		const { page = 1, limit = 10, status, search } = req.query;

		const query = {};
		if (status) query.status = status;
		if (search) {
			query.$or = [
				{ name: { $regex: search, $options: 'i' } },
				{ email: { $regex: search, $options: 'i' } },
				{ title: { $regex: search, $options: 'i' } },
			];
		}

		const vendors = await Vendor.find(query)
			.sort({ createdAt: -1 })
			.limit(limit * 1)
			.skip((page - 1) * limit)
			.populate('products', 'name')
			.populate('reviews', 'rating');

		const total = await Vendor.countDocuments(query);

		// Calculate additional stats for each vendor
		const vendorsWithStats = await Promise.all(
			vendors.map(async (vendor) => {
				const productCount = await Product.countDocuments({
					vendorId: vendor._id,
				});
				const categoryCount = vendor.categories?.length || 0;

				return {
					...vendor.toObject(),
					totalProducts: productCount,
					totalCategories: categoryCount,
				};
			})
		);

		res.json({
			success: true,
			data: {
				vendors: vendorsWithStats,
				totalPages: Math.ceil(total / limit),
				currentPage: parseInt(page),
				total,
			},
		});
	} catch (error) {
		console.error('Get all vendors error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch vendors',
			error: error.message,
		});
	}
};

// Update vendor status
const updateVendorStatus = async (req, res) => {
	try {
		const { vendorId } = req.params;
		const { status } = req.body;

		const validStatuses = ['active', 'inactive', 'suspended', 'pending'];
		if (!validStatuses.includes(status)) {
			return res.status(400).json({
				success: false,
				message: 'Invalid status value',
			});
		}

		const vendor = await Vendor.findById(vendorId);
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		vendor.status = status;
		if (status === 'active') {
			vendor.isVerified = true;
		}
		await vendor.save();

		res.json({
			success: true,
			message: `Vendor status updated to ${status}`,
			data: { vendor },
		});
	} catch (error) {
		console.error('Update vendor status error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to update vendor status',
			error: error.message,
		});
	}
};

// Create vendor by admin
const createVendor = async (req, res) => {
	try {
		// ✅ NEW: Get all platform categories to assign to new vendor
		const platformCategories = await Category.find({
			categoryType: 'platform',
			isActive: true,
		});

		const allPlatformCategoryTitles = platformCategories.map(
			(cat) => cat.title
		);

		console.log(
			'🔍 Assigning platform categories to new vendor:',
			allPlatformCategoryTitles
		);

		const vendorData = {
			...req.body,
			status: 'active', // Admin-created vendors are active by default
			isVerified: true,
			// ✅ NEW: Automatically assign all platform categories
			categories: allPlatformCategoryTitles,
		};

		const vendor = new Vendor(vendorData);
		await vendor.save();

		console.log(
			'✅ New vendor created with all platform categories:',
			vendor.name
		);
		console.log('📊 Categories assigned:', allPlatformCategoryTitles.length);

		res.status(201).json({
			success: true,
			message: 'Vendor created successfully with all platform categories',
			data: {
				vendor,
				categoriesAssigned: allPlatformCategoryTitles.length,
				platformCategories: allPlatformCategoryTitles,
			},
		});
	} catch (error) {
		console.error('Create vendor error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to create vendor',
			error: error.message,
		});
	}
};

// Get vendor by ID for admin
const getVendorById = async (req, res) => {
	try {
		const vendor = await Vendor.findById(req.params.vendorId)
			.populate('products')
			.populate('reviews');

		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		res.json({
			success: true,
			data: { vendor },
		});
	} catch (error) {
		console.error('Get vendor by ID error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch vendor',
			error: error.message,
		});
	}
};

// Get vendor categories for admin
const getVendorCategories = async (req, res) => {
	try {
		const { vendorId } = req.params;

		const vendor = await Vendor.findById(vendorId);
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Get registered platform categories
		const platformCategories = await Category.find({
			title: { $in: vendor.categories || [] },
			categoryType: 'platform',
			isActive: true,
		});

		// Get custom categories created by vendor
		const customCategories = await Category.find({
			vendorId: vendorId,
			categoryType: 'vendor',
			isActive: true,
		});

		// Combine and format categories
		const allCategories = [
			...platformCategories.map((cat) => ({
				...cat.toObject(),
				source: 'platform',
			})),
			...customCategories.map((cat) => ({
				...cat.toObject(),
				source: 'custom',
			})),
		];

		res.json({
			success: true,
			data: allCategories,
		});
	} catch (error) {
		console.error('Get vendor categories error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch vendor categories',
			error: error.message,
		});
	}
};

// Update vendor categories
const updateVendorCategories = async (req, res) => {
	try {
		const { vendorId } = req.params;
		const { categories } = req.body;

		const vendor = await Vendor.findById(vendorId);
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Validate categories exist
		const existingCategories = await Category.find({
			title: { $in: categories },
			isActive: true,
		});

		const validCategories = existingCategories.map((cat) => cat.title);

		vendor.categories = validCategories;
		await vendor.save();

		res.json({
			success: true,
			message: 'Vendor categories updated successfully',
			data: { vendor },
		});
	} catch (error) {
		console.error('Update vendor categories error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to update vendor categories',
			error: error.message,
		});
	}
};

// Get admin dashboard stats
const getAdminStats = async (req, res) => {
	try {
		const totalVendors = await Vendor.countDocuments();
		const activeVendors = await Vendor.countDocuments({ status: 'active' });
		const pendingVendors = await Vendor.countDocuments({ status: 'pending' });
		const totalProducts = await Product.countDocuments();
		const totalCategories = await Category.countDocuments();

		// Calculate growth (mock data - you can implement real calculation)
		const previousPeriod = {
			vendors: Math.floor(totalVendors * 0.9),
			products: Math.floor(totalProducts * 0.85),
			categories: Math.floor(totalCategories * 0.95),
		};

		res.json({
			success: true,
			data: {
				totalVendors,
				activeVendors,
				pendingVendors,
				totalProducts,
				totalCategories,
				previousPeriod,
			},
		});
	} catch (error) {
		console.error('Get admin stats error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch admin stats',
			error: error.message,
		});
	}
};

module.exports = {
	getAllVendors,
	updateVendorStatus,
	createVendor,
	getVendorById,
	getVendorCategories,
	updateVendorCategories,
	getAdminStats,
};
