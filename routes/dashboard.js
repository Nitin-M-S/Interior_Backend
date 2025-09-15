const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const Category = require('../models/Category');
const Message = require('../models/Message');
const Review = require('../models/Review');

// Get admin dashboard stats
router.get(
	'/admin/stats',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const totalProducts = await Product.countDocuments();
			const totalCategories = await Category.countDocuments();
			const totalMessages = await Message.countDocuments();
			const totalVendors = await Vendor.countDocuments();

			const productsGrowth = '+12%';
			const categoriesGrowth = '+8%';
			const messagesGrowth = '+23%';

			const reviews = await Review.find({ status: 'approved' });
			const averageRating =
				reviews.length > 0
					? (
							reviews.reduce((sum, review) => sum + review.rating, 0) /
							reviews.length
					  ).toFixed(1)
					: '0.0';
			const ratingGrowth = '+0.2';

			res.json({
				success: true,
				data: {
					totalProducts,
					totalCategories,
					totalMessages,
					totalVendors,
					productsGrowth,
					categoriesGrowth,
					messagesGrowth,
					averageRating: parseFloat(averageRating),
					ratingGrowth,
				},
			});
		} catch (error) {
			console.error('Get admin dashboard stats error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to get dashboard stats',
				error: error.message,
			});
		}
	}
);

// Get recent activities
router.get('/activities', auth.authenticate, async (req, res) => {
	try {
		const limit = parseInt(req.query.limit) || 10;

		// Get recent products, reviews, messages, etc.
		const recentProducts = await Product.find()
			.populate('vendorId', 'businessName')
			.sort({ createdAt: -1 })
			.limit(2);

		const recentReviews = await Review.find()
			.populate('vendorId', 'businessName')
			.populate('userId', 'name')
			.sort({ createdAt: -1 })
			.limit(2);

		// Format activities
		const activities = [];

		recentProducts.forEach((product) => {
			activities.push({
				id: product._id,
				type: 'Design',
				title: `New ${product.category} Design added`,
				vendor: product.vendorId?.businessName || 'Unknown Vendor',
				time: getTimeAgo(product.createdAt),
				status: 'active',
				createdAt: product.createdAt, // Keep original date for sorting
			});
		});

		recentReviews.forEach((review) => {
			activities.push({
				id: review._id,
				type: 'Review',
				title: `${review.rating}-star review received`,
				vendor: review.vendorId?.businessName || 'Unknown Vendor',
				time: getTimeAgo(review.createdAt),
				status: review.status,
				createdAt: review.createdAt, // Keep original date for sorting
			});
		});

		// Sort by most recent and limit
		activities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

		// Remove createdAt from final response
		const finalActivities = activities.slice(0, limit).map((activity) => {
			const { createdAt, ...activityWithoutCreatedAt } = activity;
			return activityWithoutCreatedAt;
		});

		res.json({
			success: true,
			data: finalActivities,
		});
	} catch (error) {
		console.error('Get recent activities error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to get recent activities',
			error: error.message,
		});
	}
});

// Get top vendors
router.get('/top-vendors', auth.authenticate, async (req, res) => {
	try {
		const limit = parseInt(req.query.limit) || 5;
		const metric = req.query.metric || 'revenue';

		// Get vendors with their stats
		const vendors = await Vendor.find({ status: 'active' })
			.populate('userId', 'name email')
			.sort({ averageRating: -1 })
			.limit(limit);

		// Get product counts for each vendor
		const vendorsWithStats = await Promise.all(
			vendors.map(async (vendor) => {
				const productCount = await Product.countDocuments({
					vendorId: vendor._id,
				});
				const reviews = await Review.find({
					vendorId: vendor._id,
					status: 'approved',
				});
				const averageRating =
					reviews.length > 0
						? (
								reviews.reduce((sum, review) => sum + review.rating, 0) /
								reviews.length
						  ).toFixed(1)
						: '0.0';

				return {
					id: vendor._id,
					name: vendor.businessName,
					specialty:
						vendor.professionType ||
						vendor.description?.substring(0, 30) + '...',
					products: productCount,
					rating: parseFloat(averageRating),
					revenue: `₹${Math.floor(Math.random() * 10 + 1)},${Math.floor(
						Math.random() * 90 + 10
					)},000`, // Placeholder
					profileImageUrl: vendor.images?.profileImage,
				};
			})
		);

		res.json({
			success: true,
			data: vendorsWithStats,
		});
	} catch (error) {
		console.error('Get top vendors error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to get top vendors',
			error: error.message,
		});
	}
});

// Helper function to get time ago
function getTimeAgo(date) {
	const now = new Date();
	const diffInMinutes = Math.floor((now - new Date(date)) / (1000 * 60));

	if (diffInMinutes < 60) {
		return `${diffInMinutes} minutes ago`;
	} else if (diffInMinutes < 1440) {
		const hours = Math.floor(diffInMinutes / 60);
		return `${hours} hour${hours > 1 ? 's' : ''} ago`;
	} else {
		const days = Math.floor(diffInMinutes / 1440);
		return `${days} day${days > 1 ? 's' : ''} ago`;
	}
}

// Get vendor dashboard stats (for vendor users)
router.get(
	'/vendor/stats',
	auth.authenticate,
	auth.isVendor,
	async (req, res) => {
		try {
			const vendorId = req.user.vendorId || req.user._id;

			const totalProducts = await Product.countDocuments({ vendorId });
			const totalCategories = await Category.countDocuments({ vendorId });
			const totalMessages = await Message.countDocuments({ vendorId });

			const reviews = await Review.find({ vendorId, status: 'approved' });
			const averageRating =
				reviews.length > 0
					? (
							reviews.reduce((sum, review) => sum + review.rating, 0) /
							reviews.length
					  ).toFixed(1)
					: '0.0';

			res.json({
				success: true,
				data: {
					totalProducts,
					totalCategories,
					totalMessages,
					totalReviews: reviews.length,
					averageRating: parseFloat(averageRating),
					productsGrowth: '+5%', // Placeholder
					messagesGrowth: '+12%', // Placeholder
					ratingGrowth: '+0.1', // Placeholder
				},
			});
		} catch (error) {
			console.error('Get vendor dashboard stats error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to get vendor dashboard stats',
				error: error.message,
			});
		}
	}
);

// Add this route for vendor profile management
router.get('/vendor/my-profile', auth.authenticate, async (req, res) => {
	try {
		const vendorId = req.user.vendorId || req.user._id;

		const vendor = await Vendor.findById(vendorId).populate(
			'userId',
			'name email'
		);

		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor profile not found',
			});
		}

		res.json({
			success: true,
			data: {
				vendor: vendor,
			},
		});
	} catch (error) {
		console.error('Get vendor profile error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to get vendor profile',
			error: error.message,
		});
	}
});

// Get all products grouped by vendor (for admin)
router.get(
	'/admin/products',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const { page = 1, limit = 10, vendorId, category, status } = req.query;
			const skip = (page - 1) * limit;

			// Build query
			let query = {};
			if (vendorId) query.vendorId = vendorId;
			if (category) query.category = new RegExp(category, 'i');
			if (status) query.status = status;

			// Get products with vendor details
			const products = await Product.find(query)
				.populate('vendorId', 'businessName email phone status averageRating')
				.populate('category')
				.sort({ createdAt: -1 })
				.skip(skip)
				.limit(parseInt(limit));

			const totalProducts = await Product.countDocuments(query);

			// Group products by vendor for better organization
			const productsByVendor = {};
			products.forEach((product) => {
				const vendorKey = product.vendorId?._id || 'unassigned';
				if (!productsByVendor[vendorKey]) {
					productsByVendor[vendorKey] = {
						vendor: product.vendorId,
						products: [],
					};
				}
				productsByVendor[vendorKey].products.push(product);
			});

			res.json({
				success: true,
				data: {
					products,
					productsByVendor,
					totalProducts,
					currentPage: parseInt(page),
					totalPages: Math.ceil(totalProducts / limit),
					hasMore: skip + products.length < totalProducts,
				},
			});
		} catch (error) {
			console.error('Get admin products error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to get products',
				error: error.message,
			});
		}
	}
);

// Get single product for admin (with full vendor details)
router.get(
	'/admin/products/:id',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const product = await Product.findById(req.params.id)
				.populate(
					'vendorId',
					'businessName email phone status averageRating location'
				)
				.populate('category');

			if (!product) {
				return res.status(404).json({
					success: false,
					message: 'Product not found',
				});
			}

			res.json({
				success: true,
				data: product,
			});
		} catch (error) {
			console.error('Get admin product error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to get product',
				error: error.message,
			});
		}
	}
);

// Update product (admin)
router.put(
	'/admin/products/:id',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
				new: true,
				runValidators: true,
			}).populate('vendorId', 'businessName email');

			if (!product) {
				return res.status(404).json({
					success: false,
					message: 'Product not found',
				});
			}

			res.json({
				success: true,
				data: product,
				message: 'Product updated successfully',
			});
		} catch (error) {
			console.error('Update admin product error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to update product',
				error: error.message,
			});
		}
	}
);

// Delete product (admin)
router.delete(
	'/admin/products/:id',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const product = await Product.findByIdAndDelete(req.params.id);

			if (!product) {
				return res.status(404).json({
					success: false,
					message: 'Product not found',
				});
			}

			res.json({
				success: true,
				message: 'Product deleted successfully',
			});
		} catch (error) {
			console.error('Delete admin product error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to delete product',
				error: error.message,
			});
		}
	}
);
// Get all unique categories (platform + custom)
router.get(
	'/admin/categories',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const { page = 1, limit = 10, type, isActive } = req.query;
			const skip = (page - 1) * limit;

			// Build query
			let query = {};
			if (type) query.categoryType = type;
			if (isActive !== undefined) query.isActive = isActive === 'true';

			// Get categories with vendor and product counts
			const categories = await Category.find(query)
				.populate('vendorId', 'businessName email') // For custom categories
				.sort({ createdAt: -1 })
				.skip(skip)
				.limit(parseInt(limit));

			// Get product counts for each category
			const categoriesWithStats = await Promise.all(
				categories.map(async (category) => {
					const productCount = await Product.countDocuments({
						category: category.name,
					});

					return {
						...category.toObject(),
						productCount,
						createdBy: category.vendorId ? 'Vendor' : 'Platform',
					};
				})
			);

			const totalCategories = await Category.countDocuments(query);

			res.json({
				success: true,
				data: {
					categories: categoriesWithStats,
					totalCategories,
					currentPage: parseInt(page),
					totalPages: Math.ceil(totalCategories / limit),
					hasMore: skip + categories.length < totalCategories,
				},
			});
		} catch (error) {
			console.error('Get admin categories error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to get categories',
				error: error.message,
			});
		}
	}
);

// Create category (admin)
router.post(
	'/admin/categories',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const category = new Category({
				...req.body,
				categoryType: 'platform', // Admin creates platform categories
			});

			await category.save();

			res.status(201).json({
				success: true,
				data: category,
				message: 'Category created successfully',
			});
		} catch (error) {
			console.error('Create admin category error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to create category',
				error: error.message,
			});
		}
	}
);

// Update category (admin)
router.put(
	'/admin/categories/:id',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const category = await Category.findByIdAndUpdate(
				req.params.id,
				req.body,
				{ new: true, runValidators: true }
			);

			if (!category) {
				return res.status(404).json({
					success: false,
					message: 'Category not found',
				});
			}

			res.json({
				success: true,
				data: category,
				message: 'Category updated successfully',
			});
		} catch (error) {
			console.error('Update admin category error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to update category',
				error: error.message,
			});
		}
	}
);

// Delete category (admin)
router.delete(
	'/admin/categories/:id',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			// Check if category is being used by products
			const productCount = await Product.countDocuments({
				category: req.params.id,
			});

			if (productCount > 0) {
				return res.status(400).json({
					success: false,
					message: `Cannot delete category. ${productCount} products are using this category.`,
				});
			}

			const category = await Category.findByIdAndDelete(req.params.id);

			if (!category) {
				return res.status(404).json({
					success: false,
					message: 'Category not found',
				});
			}

			res.json({
				success: true,
				message: 'Category deleted successfully',
			});
		} catch (error) {
			console.error('Delete admin category error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to delete category',
				error: error.message,
			});
		}
	}
);

// Get all vendors (admin)
router.get(
	'/admin/vendors',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const { page = 1, limit = 10, status, search } = req.query;
			const skip = (page - 1) * limit;

			// Build query
			let query = {};
			if (status) query.status = status;
			if (search) {
				query.$or = [
					{ businessName: new RegExp(search, 'i') },
					{ email: new RegExp(search, 'i') },
					{ phone: new RegExp(search, 'i') },
				];
			}

			// Get vendors with user details and stats
			const vendors = await Vendor.find(query)
				.populate('userId', 'name email phone')
				.sort({ createdAt: -1 })
				.skip(skip)
				.limit(parseInt(limit));

			// Get stats for each vendor
			const vendorsWithStats = await Promise.all(
				vendors.map(async (vendor) => {
					const productCount = await Product.countDocuments({
						vendorId: vendor._id,
					});

					const reviewCount = await Review.countDocuments({
						vendorId: vendor._id,
						status: 'approved',
					});

					const messageCount = await Message.countDocuments({
						vendorId: vendor._id,
					});

					return {
						...vendor.toObject(),
						stats: {
							productCount,
							reviewCount,
							messageCount,
						},
					};
				})
			);

			const totalVendors = await Vendor.countDocuments(query);

			res.json({
				success: true,
				data: {
					vendors: vendorsWithStats,
					totalVendors,
					currentPage: parseInt(page),
					totalPages: Math.ceil(totalVendors / limit),
					hasMore: skip + vendors.length < totalVendors,
				},
			});
		} catch (error) {
			console.error('Get admin vendors error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to get vendors',
				error: error.message,
			});
		}
	}
);

// Get single vendor (admin)
router.get(
	'/admin/vendors/:id',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const vendor = await Vendor.findById(req.params.id)
				.populate('userId', 'name email phone')
				.populate('categories');

			if (!vendor) {
				return res.status(404).json({
					success: false,
					message: 'Vendor not found',
				});
			}

			// Get vendor's products, reviews, and messages
			const [products, reviews, messages] = await Promise.all([
				Product.find({ vendorId: vendor._id }).limit(5),
				Review.find({ vendorId: vendor._id }).limit(5),
				Message.find({ vendorId: vendor._id }).limit(5),
			]);

			res.json({
				success: true,
				data: {
					vendor,
					recentProducts: products,
					recentReviews: reviews,
					recentMessages: messages,
				},
			});
		} catch (error) {
			console.error('Get admin vendor error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to get vendor',
				error: error.message,
			});
		}
	}
);

// Update vendor (admin)
router.put(
	'/admin/vendors/:id',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const vendor = await Vendor.findByIdAndUpdate(req.params.id, req.body, {
				new: true,
				runValidators: true,
			}).populate('userId', 'name email phone');

			if (!vendor) {
				return res.status(404).json({
					success: false,
					message: 'Vendor not found',
				});
			}

			res.json({
				success: true,
				data: vendor,
				message: 'Vendor updated successfully',
			});
		} catch (error) {
			console.error('Update admin vendor error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to update vendor',
				error: error.message,
			});
		}
	}
);

// Delete vendor (admin)
router.delete(
	'/admin/vendors/:id',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			// Check if vendor has products
			const productCount = await Product.countDocuments({
				vendorId: req.params.id,
			});

			if (productCount > 0) {
				return res.status(400).json({
					success: false,
					message: `Cannot delete vendor. ${productCount} products are associated with this vendor.`,
				});
			}

			const vendor = await Vendor.findByIdAndDelete(req.params.id);

			if (!vendor) {
				return res.status(404).json({
					success: false,
					message: 'Vendor not found',
				});
			}

			res.json({
				success: true,
				message: 'Vendor deleted successfully',
			});
		} catch (error) {
			console.error('Delete admin vendor error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to delete vendor',
				error: error.message,
			});
		}
	}
);

// Approve vendor (admin)
router.patch(
	'/admin/vendors/:id/approve',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const vendor = await Vendor.findByIdAndUpdate(
				req.params.id,
				{ status: 'active' },
				{ new: true }
			).populate('userId', 'name email');

			if (!vendor) {
				return res.status(404).json({
					success: false,
					message: 'Vendor not found',
				});
			}

			res.json({
				success: true,
				data: vendor,
				message: 'Vendor approved successfully',
			});
		} catch (error) {
			console.error('Approve vendor error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to approve vendor',
				error: error.message,
			});
		}
	}
);

// Reject vendor (admin)
router.patch(
	'/admin/vendors/:id/reject',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const vendor = await Vendor.findByIdAndUpdate(
				req.params.id,
				{ status: 'rejected' },
				{ new: true }
			).populate('userId', 'name email');

			if (!vendor) {
				return res.status(404).json({
					success: false,
					message: 'Vendor not found',
				});
			}

			res.json({
				success: true,
				data: vendor,
				message: 'Vendor rejected successfully',
			});
		} catch (error) {
			console.error('Reject vendor error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to reject vendor',
				error: error.message,
			});
		}
	}
);

// Updated admin dashboard stats
router.get(
	'/admin/stats',
	auth.authenticate,
	auth.isAdmin,
	async (req, res) => {
		try {
			const totalProducts = await Product.countDocuments();
			const totalCategories = await Category.countDocuments();
			const totalMessages = await Message.countDocuments();
			const totalVendors = await Vendor.countDocuments();
			const activeVendors = await Vendor.countDocuments({ status: 'active' });
			const pendingVendors = await Vendor.countDocuments({ status: 'pending' });

			const reviews = await Review.find({ status: 'approved' });
			const averageRating =
				reviews.length > 0
					? (
							reviews.reduce((sum, review) => sum + review.rating, 0) /
							reviews.length
					  ).toFixed(1)
					: '0.0';

			// Get growth statistics (placeholder - implement actual growth calculation)
			const productsGrowth = '+12%';
			const categoriesGrowth = '+8%';
			const messagesGrowth = '+23%';
			const vendorsGrowth = '+15%';
			const ratingGrowth = '+0.2';

			res.json({
				success: true,
				data: {
					totalProducts,
					totalCategories,
					totalMessages,
					totalVendors,
					activeVendors,
					pendingVendors,
					productsGrowth,
					categoriesGrowth,
					messagesGrowth,
					vendorsGrowth,
					averageRating: parseFloat(averageRating),
					ratingGrowth,
				},
			});
		} catch (error) {
			console.error('Get admin dashboard stats error:', error);
			res.status(500).json({
				success: false,
				message: 'Failed to get dashboard stats',
				error: error.message,
			});
		}
	}
);

module.exports = router;
