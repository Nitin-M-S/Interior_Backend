const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Message = require('../models/Message');
const emailService = require('../services/emailService');
const Category = require('../models/Category');
const { uploadImage } = require('../config/cloudinary');
const { INTERIOR_TAGS } = require('../models/Product');
const getAllVendors = async (req, res) => {
	try {
		const queryTimeout = 15000; // 15 seconds
		const {
			page = 1,
			limit = 10,
			category,
			city,
			state,
			professionType,
			budgetLevel,
			rating,
			search,
		} = req.query;
		const maxLimit = 50;
		const actualLimit = Math.min(parseInt(limit), maxLimit);
		const query = { status: 'active' };

		// Apply filters
		if (category) query.categories = { $in: [category] };
		if (city) query['location.city'] = city;
		if (state) query['location.state'] = state;
		if (professionType) query.professionType = professionType;
		if (budgetLevel) query.budgetLevel = budgetLevel;
		if (rating) query.rating = { $gte: parseFloat(rating) };
		if (search) {
			query.$or = [
				{ title: { $regex: search, $options: 'i' } },
				{ name: { $regex: search, $options: 'i' } },
				{ about: { $regex: search, $options: 'i' } },
			];
		}
		const vendorsQuery = Vendor.find(query)
			.select('-firebaseUid')
			.sort({ rating: -1, createdAt: -1 })
			.limit(actualLimit)
			.skip((page - 1) * actualLimit)
			.populate('reviews', 'rating reviewText createdAt')
			.maxTimeMS(queryTimeout);

		const countQuery = Vendor.countDocuments(query).maxTimeMS(queryTimeout);
		const [vendors, total] = await Promise.all([
			vendorsQuery.exec(),
			countQuery.exec(),
		]);

		res.json({
			success: true,
			data: {
				vendors,
				totalPages: Math.ceil(total / limit),
				currentPage: page,
				total,
			},
		});
	} catch (error) {
		console.error('Get all vendors error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getVendorById = async (req, res) => {
	try {
		const vendor = await Vendor.findById(req.params.id)
			.select('-firebaseUid')
			.populate('reviews', 'rating reviewText createdAt userId')
			.populate('products', 'name thumbnailImage priceRange rating category vendorName');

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
			message: 'Server error',
			error: error.message,
		});
	}
};

const getAvailableTags = async (req, res) => {
	try {
		res.json({
			success: true,
			data: {
				tags: INTERIOR_TAGS,
				totalTags: INTERIOR_TAGS.length,
			},
		});
	} catch (error) {
		console.error('Get available tags error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch available tags',
			error: error.message,
		});
	}
};

// Get popular tags based on product usage
const getPopularTags = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Get tag usage statistics
		const tagUsage = await Product.aggregate([
			{
				$match: {
					vendorId: vendor._id,
					status: 'active',
				},
			},
			{
				$unwind: '$tags',
			},
			{
				$group: {
					_id: '$tags',
					count: { $sum: 1 },
				},
			},
			{
				$sort: { count: -1 },
			},
			{
				$limit: 10,
			},
		]);

		res.json({
			success: true,
			data: {
				popularTags: tagUsage,
				allTags: INTERIOR_TAGS,
			},
		});
	} catch (error) {
		console.error('Get popular tags error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch popular tags',
			error: error.message,
		});
	}
};

// Ensure your backend handles credentials correctly
// vendorController.js
const updateVendorProfile = async (req, res) => {
	try {
		const firebaseUid = req.user.uid;
		const updateData = req.body;

		console.log('🔍 Backend received update data:', updateData);
		console.log('🔍 Files received:', req.files);

		const existingVendor = await Vendor.findOne({ firebaseUid: firebaseUid });
		if (!existingVendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor profile not found',
			});
		}

		const updateFields = {};

		// ✅ FIXED: Handle string fields properly from FormData
		if (updateData.name !== undefined && updateData.name !== '')
			updateFields.name = String(updateData.name);
		if (updateData.title !== undefined && updateData.title !== '')
			updateFields.title = String(updateData.title);
		if (updateData.email !== undefined && updateData.email !== '')
			updateFields.email = String(updateData.email);
		if (updateData.phone !== undefined && updateData.phone !== '')
			updateFields.phone = String(updateData.phone);
		if (
			updateData.professionType !== undefined &&
			updateData.professionType !== ''
		)
			updateFields.professionType = String(updateData.professionType);
		if (updateData.license !== undefined && updateData.license !== '')
			updateFields.license = String(updateData.license);
		if (updateData.about !== undefined && updateData.about !== '')
			updateFields.about = String(updateData.about);
		if (updateData.budgetLevel !== undefined && updateData.budgetLevel !== '')
			updateFields.budgetLevel = String(updateData.budgetLevel);

		// ✅ FIXED: Handle location object from FormData
		if (
			updateData['location.city'] ||
			updateData['location.state'] ||
			updateData['location.pincode']
		) {
			updateFields.location = {
				city:
					updateData['location.city'] || existingVendor.location?.city || '',
				state:
					updateData['location.state'] || existingVendor.location?.state || '',
				pincode:
					updateData['location.pincode'] ||
					existingVendor.location?.pincode ||
					'',
				geo: existingVendor.location?.geo || {
					type: 'Point',
					coordinates: [0, 0],
				},
			};
		}

		// ✅ FIXED: Handle array fields from FormData
		if (updateData.credentials !== undefined) {
			if (typeof updateData.credentials === 'string') {
				updateFields.credentials = updateData.credentials
					.split(',')
					.map((item) => item.trim())
					.filter(Boolean);
			} else if (Array.isArray(updateData.credentials)) {
				updateFields.credentials = updateData.credentials;
			}
		}

		if (updateData.categories !== undefined) {
			if (typeof updateData.categories === 'string') {
				updateFields.categories = updateData.categories
					.split(',')
					.map((item) => item.trim())
					.filter(Boolean);
			} else if (Array.isArray(updateData.categories)) {
				updateFields.categories = updateData.categories;
			}
		}

		if (updateData.projectTypes !== undefined) {
			if (typeof updateData.projectTypes === 'string') {
				updateFields.projectTypes = updateData.projectTypes
					.split(',')
					.map((item) => item.trim())
					.filter(Boolean);
			} else if (Array.isArray(updateData.projectTypes)) {
				updateFields.projectTypes = updateData.projectTypes;
			}
		}

		if (updateData.styles !== undefined) {
			if (typeof updateData.styles === 'string') {
				updateFields.styles = updateData.styles
					.split(',')
					.map((item) => item.trim())
					.filter(Boolean);
			} else if (Array.isArray(updateData.styles)) {
				updateFields.styles = updateData.styles;
			}
		}

		if (updateData.languages !== undefined) {
			if (typeof updateData.languages === 'string') {
				updateFields.languages = updateData.languages
					.split(',')
					.map((item) => item.trim())
					.filter(Boolean);
			} else if (Array.isArray(updateData.languages)) {
				updateFields.languages = updateData.languages;
			}
		}

		if (updateData.businessHighlights !== undefined) {
			if (typeof updateData.businessHighlights === 'string') {
				updateFields.businessHighlights = updateData.businessHighlights
					.split(',')
					.map((item) => item.trim())
					.filter(Boolean);
			} else if (Array.isArray(updateData.businessHighlights)) {
				updateFields.businessHighlights = updateData.businessHighlights;
			}
		}

		// ✅ FIXED: Handle file uploads if present
		if (req.files) {
			updateFields.images = updateFields.images || existingVendor.images || {};

			if (req.files.profileImage && req.files.profileImage[0]) {
				// Handle profile image upload to Cloudinary
				const profileImageResult = await uploadImage(
					req.files.profileImage[0].buffer
				);
				updateFields.images.profileImage = profileImageResult.public_id;
			}

			if (req.files.coverImage && req.files.coverImage[0]) {
				// Handle cover image upload to Cloudinary
				const coverImageResult = await uploadImage(
					req.files.coverImage[0].buffer
				);
				updateFields.images.coverImage = coverImageResult.public_id;
			}

			if (req.files.portfolio && req.files.portfolio.length > 0) {
				// Handle portfolio images upload to Cloudinary
				const portfolioResults = await Promise.all(
					req.files.portfolio.map((file) => uploadImage(file.buffer))
				);
				updateFields.images.portfolio = portfolioResults.map(
					(result) => result.public_id
				);
			}
		}

		// Always update timestamp
		updateFields.updatedAt = new Date();

		console.log('🔍 Final fields to update:', updateFields);

		// ✅ FIXED: Ensure the query matches exactly
		const updatedVendor = await Vendor.findOneAndUpdate(
			{ firebaseUid: firebaseUid },
			{ $set: updateFields },
			{
				new: true, // Return updated document
				runValidators: true,
				upsert: false,
			}
		);

		if (!updatedVendor) {
			return res.status(404).json({
				success: false,
				message: 'Failed to update vendor profile',
			});
		}

		console.log('✅ Vendor updated successfully:', updatedVendor._id);
		res.status(200).json({
			success: true,
			message: 'Profile updated successfully',
			data: {
				vendor: updatedVendor,
			},
		});
	} catch (error) {
		console.error('❌ Vendor profile update error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to update profile',
			error: error.message,
		});
	}
};

const getVendorDashboard = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Existing stats
		const productsCount = await Product.countDocuments({
			vendorId: vendor._id,
		});
		const reviewsCount = await Review.countDocuments({ vendorId: vendor._id });
		const messagesCount = await Message.countDocuments({
			vendorId: vendor._id,
			status: 'unread',
		});

		// ✅ NEW: Category statistics
		const generalCategoriesCount = vendor.categories?.length || 0;
		const customCategoriesCount = await Category.countDocuments({
			vendorId: vendor._id,
			categoryType: 'vendor',
			isActive: true,
		});

		// ✅ NEW: Get registered general categories details
		const registeredGeneralCategories = await Category.find({
			title: { $in: vendor.categories || [] },
			categoryType: 'platform',
			isActive: true,
		}).select('title description');

		// ✅ NEW: Get custom categories details
		const customCategories = await Category.find({
			vendorId: vendor._id,
			categoryType: 'vendor',
			isActive: true,
		}).select('title description');

		// Existing queries for recent data
		const recentReviews = await Review.find({ vendorId: vendor._id })
			.sort({ createdAt: -1 })
			.limit(5)
			.populate('userId', 'name');

		const recentMessages = await Message.find({ vendorId: vendor._id })
			.sort({ createdAt: -1 })
			.limit(5)
			.populate('userId', 'name');

		// ✅ UPDATED: Enhanced response format
		res.json({
			success: true,
			data: {
				vendor,
				stats: {
					productsCount,
					reviewsCount,
					messagesCount,
					rating: vendor.rating,
					// ✅ NEW: Category statistics
					categoryStats: {
						generalCategoriesCount,
						customCategoriesCount,
						totalCategories: generalCategoriesCount + customCategoriesCount,
					},
				},
				// ✅ NEW: Category details
				categories: {
					registered: registeredGeneralCategories,
					custom: customCategories,
				},
				recentReviews,
				recentMessages,
			},
		});
	} catch (error) {
		console.error('Get vendor dashboard error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getVendorProfile = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });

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
			message: 'Server error',
			error: error.message,
		});
	}
};

const getCategoryBreakdown = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Get registered general categories with product counts
		const registeredCategories = await Category.find({
			title: { $in: vendor.categories || [] },
			categoryType: 'platform',
			isActive: true,
		});

		const registeredWithCounts = await Promise.all(
			registeredCategories.map(async (category) => {
				const productCount = await Product.countDocuments({
					vendorId: vendor._id,
					category: category.title,
					status: 'active',
				});

				return {
					...category.toObject(),
					productCount,
					source: 'platform',
				};
			})
		);

		// Get custom categories with product counts
		const customCategories = await Category.find({
			vendorId: vendor._id,
			categoryType: 'vendor',
			isActive: true,
		});

		const customWithCounts = await Promise.all(
			customCategories.map(async (category) => {
				const productCount = await Product.countDocuments({
					vendorId: vendor._id,
					category: category.title,
					status: 'active',
				});

				return {
					...category.toObject(),
					productCount,
					source: 'custom',
				};
			})
		);

		res.json({
			success: true,
			data: {
				summary: {
					registeredGeneral: registeredWithCounts.length,
					customCategories: customWithCounts.length,
					totalCategories:
						registeredWithCounts.length + customWithCounts.length,
				},
				categories: {
					registered: registeredWithCounts,
					custom: customWithCounts,
				},
			},
		});
	} catch (error) {
		console.error('Get category breakdown error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

// ✅ Debug function for troubleshooting
const debugVendorProfile = async (req, res) => {
	try {
		const firebaseUid = req.user.uid;

		const vendor = await Vendor.findOne({ firebaseUid: firebaseUid });

		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		console.log('🔍 Raw vendor from database:', vendor);

		res.json({
			success: true,
			vendor: vendor,
			rawData: {
				title: vendor.title,
				name: vendor.name,
				titleLength: vendor.title?.length,
				titleChars: vendor.title?.split('').map((c) => c.charCodeAt(0)),
			},
		});
	} catch (error) {
		console.error('Debug vendor profile error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

// Admin functions
const approveVendor = async (req, res) => {
	try {
		const vendor = await Vendor.findById(req.params.id);
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		vendor.status = 'active';
		vendor.isVerified = true;
		await vendor.save();

		// Send approval email
		try {
			await emailService.sendVendorApprovalEmail(vendor.email, vendor.name);
		} catch (emailError) {
			console.error('Email sending failed:', emailError);
		}

		res.json({
			success: true,
			message: 'Vendor approved successfully',
			data: { vendor },
		});
	} catch (error) {
		console.error('Approve vendor error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const rejectVendor = async (req, res) => {
	try {
		const { reason } = req.body;
		const vendor = await Vendor.findById(req.params.id);

		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		vendor.status = 'rejected';
		vendor.rejectionReason = reason;
		await vendor.save();

		res.json({
			success: true,
			message: 'Vendor rejected',
			data: { vendor },
		});
	} catch (error) {
		console.error('Reject vendor error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getPendingVendors = async (req, res) => {
	try {
		const pendingVendors = await Vendor.find({ status: 'pending' }).sort({
			createdAt: -1,
		});

		res.json({
			success: true,
			data: { vendors: pendingVendors },
		});
	} catch (error) {
		console.error('Get pending vendors error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

// Get vendor subscription plan
const getVendorPlan = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });

		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Default plan structure - you can modify based on your subscription model
		const planData = {
			currentPlan: vendor.subscriptionPlan || 'free',
			planType: vendor.planType || 'Basic',
			features: {
				maxProducts: vendor.maxProducts || 10,
				maxCategories: vendor.maxCategories || 5,
				analyticsAccess: vendor.analyticsAccess || false,
				prioritySupport: vendor.prioritySupport || false,
				customBranding: vendor.customBranding || false,
			},
			usage: {
				productsUsed: await Product.countDocuments({ vendorId: vendor._id }),
				categoriesUsed: vendor.categories?.length || 0,
			},
			billingInfo: {
				nextBillingDate: vendor.nextBillingDate || null,
				amount: vendor.planAmount || 0,
				currency: 'INR',
			},
			planLimits: {
				nearProductLimit: false,
				nearCategoryLimit: false,
			},
		};

		// Calculate if near limits
		planData.planLimits.nearProductLimit =
			planData.usage.productsUsed >= planData.features.maxProducts * 0.8;
		planData.planLimits.nearCategoryLimit =
			planData.usage.categoriesUsed >= planData.features.maxCategories * 0.8;

		res.json({
			success: true,
			data: {
				plan: planData,
				vendor: {
					id: vendor._id,
					name: vendor.name,
					planStatus: vendor.planStatus || 'active',
				},
			},
		});
	} catch (error) {
		console.error('Get vendor plan error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

// Get recent activities feed
const getRecentActivities = async (req, res) => {
	try {
		const { limit = 20 } = req.query;
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });

		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Gather recent activities from different sources
		const activities = [];

		// Recent reviews
		const recentReviews = await Review.find({ vendorId: vendor._id })
			.sort({ createdAt: -1 })
			.limit(parseInt(limit))
			.populate('userId', 'name')
			.populate('productId', 'name');

		recentReviews.forEach((review) => {
			activities.push({
				id: review._id,
				type: 'review',
				action: 'received',
				title: 'New Review Received',
				description: `${review.userId?.name || 'A customer'} reviewed ${
					review.productId?.name || 'your product'
				}`,
				rating: review.rating,
				timestamp: review.createdAt,
				metadata: {
					reviewId: review._id,
					productId: review.productId?._id,
					rating: review.rating,
					customerName: review.userId?.name,
				},
			});
		});

		// Recent messages
		const recentMessages = await Message.find({ vendorId: vendor._id })
			.sort({ createdAt: -1 })
			.limit(parseInt(limit))
			.populate('userId', 'name')
			.populate('productId', 'name');

		recentMessages.forEach((message) => {
			activities.push({
				id: message._id,
				type: 'message',
				action: 'received',
				title: 'New Message Received',
				description: `${message.name || 'A customer'} sent a message about ${
					message.productId?.name || 'your services'
				}`,
				timestamp: message.createdAt,
				metadata: {
					messageId: message._id,
					productId: message.productId?._id,
					customerName: message.name,
					status: message.status,
				},
			});
		});

		// Recent products added/updated
		const recentProducts = await Product.find({ vendorId: vendor._id })
			.sort({ updatedAt: -1 })
			.limit(parseInt(limit))
			.select('name createdAt updatedAt status');

		recentProducts.forEach((product) => {
			const isNew =
				new Date(product.createdAt) >=
				new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
			activities.push({
				id: product._id,
				type: 'product',
				action: isNew ? 'created' : 'updated',
				title: isNew ? 'Product Added' : 'Product Updated',
				description: `${product.name} was ${
					isNew ? 'added to' : 'updated in'
				} your catalog`,
				timestamp: isNew ? product.createdAt : product.updatedAt,
				metadata: {
					productId: product._id,
					productName: product.name,
					status: product.status,
				},
			});
		});

		// Sort all activities by timestamp
		activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

		// Limit final results
		const limitedActivities = activities.slice(0, parseInt(limit));

		res.json({
			success: true,
			data: {
				activities: limitedActivities,
				totalCount: activities.length,
				summary: {
					totalReviews: recentReviews.length,
					totalMessages: recentMessages.length,
					totalProducts: recentProducts.length,
				},
			},
		});
	} catch (error) {
		console.error('Get recent activities error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getPerformanceMetrics = async (req, res) => {
	try {
		const { period = 'month' } = req.query; // month, week, year
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });

		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Calculate date ranges
		let startDate;
		const endDate = new Date();

		switch (period) {
			case 'week':
				startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
				break;
			case 'year':
				startDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
				break;
			case 'month':
			default:
				startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
				break;
		}

		// Previous period calculation
		const previousStartDate = new Date(
			startDate.getTime() - (endDate.getTime() - startDate.getTime())
		);

		const [
			totalProducts,
			activeProducts,
			totalReviews,
			periodReviews,
			totalMessages,
			periodMessages,
			unreadMessages,
			// ✅ NEW: Previous period data for dynamic calculations
			prevTotalProducts,
			prevReviews,
			prevMessages,
		] = await Promise.all([
			Product.countDocuments({ vendorId: vendor._id }),
			Product.countDocuments({ vendorId: vendor._id, status: 'active' }),
			Review.countDocuments({ vendorId: vendor._id }),
			Review.countDocuments({
				vendorId: vendor._id,
				createdAt: { $gte: startDate, $lte: endDate },
			}),
			Message.countDocuments({ vendorId: vendor._id }),
			Message.countDocuments({
				vendorId: vendor._id,
				createdAt: { $gte: startDate, $lte: endDate },
			}),
			Message.countDocuments({ vendorId: vendor._id, status: 'unread' }),
			// ✅ Previous period calculations
			Product.countDocuments({
				vendorId: vendor._id,
				createdAt: { $lte: startDate },
			}),
			Review.countDocuments({
				vendorId: vendor._id,
				createdAt: { $gte: previousStartDate, $lt: startDate },
			}),
			Message.countDocuments({
				vendorId: vendor._id,
				createdAt: { $gte: previousStartDate, $lt: startDate },
			}),
		]);

		// Calculate average rating for current period
		const periodReviewsWithRating = await Review.find({
			vendorId: vendor._id,
			createdAt: { $gte: startDate, $lte: endDate },
		}).select('rating');

		const periodAverageRating =
			periodReviewsWithRating.length > 0
				? (
						periodReviewsWithRating.reduce(
							(sum, review) => sum + review.rating,
							0
						) / periodReviewsWithRating.length
				  ).toFixed(1)
				: 0;

		// ✅ Calculate average rating for previous period
		const prevPeriodReviewsWithRating = await Review.find({
			vendorId: vendor._id,
			createdAt: { $gte: previousStartDate, $lt: startDate },
		}).select('rating');

		const prevPeriodAverageRating =
			prevPeriodReviewsWithRating.length > 0
				? (
						prevPeriodReviewsWithRating.reduce(
							(sum, review) => sum + review.rating,
							0
						) / prevPeriodReviewsWithRating.length
				  ).toFixed(1)
				: 0;

		// Response time metrics
		const avgResponseTime = vendor.averageResponseTime || '2-4 hours';

		// ✅ DYNAMIC CALCULATION HELPER FUNCTIONS
		const calculateChange = (current, previous) => {
			if (previous === 0) {
				return current === 0 ? '0%' : '+100%';
			}
			const change = ((current - previous) / previous) * 100;
			return `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
		};

		const calculateTrend = (current, previous) => {
			if (previous === 0) {
				return current === 0 ? 'stable' : 'up';
			}
			const change = ((current - previous) / previous) * 100;
			if (change > 5) return 'up';
			if (change < -5) return 'down';
			return 'stable';
		};

		// ✅ Calculate response time trend (assuming we track numeric response times)
		const calculateResponseTimeTrend = (vendor) => {
			// If vendor has previous response time data, compare
			const currentResponseHours = vendor.currentResponseTime || 3; // Default 3 hours
			const previousResponseHours = vendor.previousResponseTime || 3; // Default 3 hours

			if (currentResponseHours < previousResponseHours) {
				const improvement =
					((previousResponseHours - currentResponseHours) /
						previousResponseHours) *
					100;
				return {
					change: `${improvement.toFixed(1)}% faster`,
					trend: 'up',
				};
			} else if (currentResponseHours > previousResponseHours) {
				const decline =
					((currentResponseHours - previousResponseHours) /
						previousResponseHours) *
					100;
				return {
					change: `${decline.toFixed(1)}% slower`,
					trend: 'down',
				};
			}
			return {
				change: 'No change',
				trend: 'stable',
			};
		};

		// ✅ DYNAMIC CALCULATIONS
		const totalProductsChange = calculateChange(
			totalProducts,
			prevTotalProducts
		);
		const totalProductsTrend = calculateTrend(totalProducts, prevTotalProducts);

		const averageRatingChange = calculateChange(
			parseFloat(vendor.rating || 0),
			parseFloat(prevPeriodAverageRating)
		);
		const averageRatingTrend = calculateTrend(
			parseFloat(vendor.rating || 0),
			parseFloat(prevPeriodAverageRating)
		);

		const responseTimeMetrics = calculateResponseTimeTrend(vendor);

		// Growth calculations
		const reviewGrowth =
			prevReviews > 0
				? (((periodReviews - prevReviews) / prevReviews) * 100).toFixed(1)
				: 0;
		const messageGrowth =
			prevMessages > 0
				? (((periodMessages - prevMessages) / prevMessages) * 100).toFixed(1)
				: 0;

		const performanceData = {
			period: {
				type: period,
				startDate,
				endDate,
			},
			overview: {
				totalProducts,
				activeProducts,
				inactiveProducts: totalProducts - activeProducts,
				totalReviews,
				averageRating: vendor.rating || 0,
				totalMessages,
				unreadMessages,
			},
			periodMetrics: {
				newReviews: periodReviews,
				periodAverageRating: parseFloat(periodAverageRating),
				newMessages: periodMessages,
				responseTime: avgResponseTime,
			},
			growth: {
				reviewGrowth: `${reviewGrowth >= 0 ? '+' : ''}${reviewGrowth}%`,
				messageGrowth: `${messageGrowth >= 0 ? '+' : ''}${messageGrowth}%`,
			},
			engagement: {
				reviewRate:
					totalProducts > 0
						? ((totalReviews / totalProducts) * 100).toFixed(1)
						: 0,
				responseRate:
					totalMessages > 0
						? (
								((totalMessages - unreadMessages) / totalMessages) *
								100
						  ).toFixed(1)
						: 0,
			},
			// ✅ DYNAMIC TOP METRICS (NO MORE HARDCODED VALUES)
			topMetrics: [
				{
					label: 'Total Products',
					value: totalProducts,
					change: totalProductsChange,
					trend: totalProductsTrend,
					previousValue: prevTotalProducts,
				},
				{
					label: 'Average Rating',
					value: vendor.rating || 0,
					change: averageRatingChange,
					trend: averageRatingTrend,
					previousValue: parseFloat(prevPeriodAverageRating),
				},
				{
					label: 'Response Time',
					value: avgResponseTime,
					change: responseTimeMetrics.change,
					trend: responseTimeMetrics.trend,
					previousValue: vendor.previousResponseTime || 'N/A',
				},
			],
			// ✅ Additional comparison data
			comparison: {
				currentPeriod: {
					products: totalProducts,
					reviews: periodReviews,
					messages: periodMessages,
					rating: parseFloat(periodAverageRating),
				},
				previousPeriod: {
					products: prevTotalProducts,
					reviews: prevReviews,
					messages: prevMessages,
					rating: parseFloat(prevPeriodAverageRating),
				},
			},
		};

		res.json({
			success: true,
			data: {
				performance: performanceData,
				vendor: {
					id: vendor._id,
					name: vendor.name,
					joinDate: vendor.createdAt,
				},
			},
		});
	} catch (error) {
		console.error('Get performance metrics error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const uploadPortfolioImages = async (req, res) => {
	try {
		const firebaseUid = req.user.uid;

		console.log('📤 Portfolio upload request from:', firebaseUid);
		console.log('📸 Files received:', req.files);

		// Find vendor
		const vendor = await Vendor.findOne({ firebaseUid: firebaseUid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor profile not found',
			});
		}

		// Check if portfolio images were uploaded
		if (
			!req.files ||
			!req.files.portfolio ||
			req.files.portfolio.length === 0
		) {
			return res.status(400).json({
				success: false,
				message: 'No portfolio images provided',
			});
		}

		// Upload all portfolio images to Cloudinary
		const portfolioUploadPromises = req.files.portfolio.map(async (file) => {
			try {
				const result = await uploadImage(file.buffer, 'vendor-portfolios');
				// ✅ IMPORTANT: Store full Cloudinary URL
				return result.secure_url || result.url;
			} catch (error) {
				console.error('❌ Portfolio image upload error:', error);
				throw error;
			}
		});

		const uploadedPortfolioUrls = await Promise.all(portfolioUploadPromises);

		console.log('✅ Portfolio images uploaded:', uploadedPortfolioUrls);

		// Get existing portfolio or initialize empty array
		const existingPortfolio = vendor.images?.portfolio || [];

		// Add new images to existing portfolio
		const updatedPortfolio = [...existingPortfolio, ...uploadedPortfolioUrls];

		// Update vendor with new portfolio images
		const updatedVendor = await Vendor.findOneAndUpdate(
			{ firebaseUid: firebaseUid },
			{
				$set: {
					'images.portfolio': updatedPortfolio,
					updatedAt: new Date(),
				},
			},
			{ new: true, runValidators: true }
		);

		if (!updatedVendor) {
			return res.status(404).json({
				success: false,
				message: 'Failed to update vendor portfolio',
			});
		}

		res.status(200).json({
			success: true,
			message: 'Portfolio images uploaded successfully',
			data: {
				portfolioImages: updatedPortfolio,
				totalPortfolioImages: updatedPortfolio.length,
				newImagesAdded: uploadedPortfolioUrls.length,
				vendor: {
					id: updatedVendor._id,
					name: updatedVendor.name,
					images: updatedVendor.images,
				},
			},
		});
	} catch (error) {
		console.error('❌ Portfolio upload error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to upload portfolio images',
			error: error.message,
		});
	}
};

// ✅ NEW ENDPOINT: Delete Portfolio Image
const deletePortfolioImage = async (req, res) => {
	try {
		const firebaseUid = req.user.uid;
		const { imageUrl } = req.body;

		console.log('🗑️ Delete portfolio image request:', {
			firebaseUid,
			imageUrl,
		});

		if (!imageUrl) {
			return res.status(400).json({
				success: false,
				message: 'Image URL is required',
			});
		}

		// Find vendor
		const vendor = await Vendor.findOne({ firebaseUid: firebaseUid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor profile not found',
			});
		}

		// Get existing portfolio
		const existingPortfolio = vendor.images?.portfolio || [];

		// Remove the specified image URL
		const updatedPortfolio = existingPortfolio.filter(
			(url) => url !== imageUrl
		);

		if (existingPortfolio.length === updatedPortfolio.length) {
			return res.status(404).json({
				success: false,
				message: 'Image not found in portfolio',
			});
		}

		// Update vendor
		const updatedVendor = await Vendor.findOneAndUpdate(
			{ firebaseUid: firebaseUid },
			{
				$set: {
					'images.portfolio': updatedPortfolio,
					updatedAt: new Date(),
				},
			},
			{ new: true, runValidators: true }
		);

		res.status(200).json({
			success: true,
			message: 'Portfolio image deleted successfully',
			data: {
				portfolioImages: updatedPortfolio,
				totalPortfolioImages: updatedPortfolio.length,
				deletedImageUrl: imageUrl,
			},
		});
	} catch (error) {
		console.error('❌ Portfolio delete error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to delete portfolio image',
			error: error.message,
		});
	}
};

const updateVendorImages = async (req, res) => {
	try {
		const firebaseUid = req.user.uid;

		console.log('📤 Image update request from:', firebaseUid);
		console.log('📸 Files received:', req.files);

		const vendor = await Vendor.findOne({ firebaseUid: firebaseUid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor profile not found',
			});
		}

		if (!req.files || (!req.files.profileImage && !req.files.coverImage)) {
			return res.status(400).json({
				success: false,
				message: 'No images provided for update',
			});
		}

		const updatedImages = {
			profileImage: vendor.images?.profileImage || '',
			coverImage: vendor.images?.coverImage || '',
			portfolio: vendor.images?.portfolio || [],
		};

		if (req.files.profileImage && req.files.profileImage[0]) {
			try {
				console.log('📤 Uploading new profile image to Cloudinary...');
				const profileResult = await uploadImage(
					req.files.profileImage[0].buffer,
					'vendor-profiles'
				);

				updatedImages.profileImage =
					profileResult.secure_url || profileResult.url;
				console.log(
					'✅ Profile image uploaded successfully:',
					updatedImages.profileImage
				);
			} catch (error) {
				console.error('❌ Profile image upload error:', error);
				return res.status(500).json({
					success: false,
					message: 'Failed to upload profile image',
					error: error.message,
				});
			}
		}

		// Upload cover image if provided
		if (req.files.coverImage && req.files.coverImage[0]) {
			try {
				console.log('📤 Uploading new cover image to Cloudinary...');
				const coverResult = await uploadImage(
					req.files.coverImage[0].buffer,
					'vendor-covers'
				);

				// ✅ Store full Cloudinary URL
				updatedImages.coverImage = coverResult.secure_url || coverResult.url;
				console.log(
					'✅ Cover image uploaded successfully:',
					updatedImages.coverImage
				);
			} catch (error) {
				console.error('❌ Cover image upload error:', error);
				return res.status(500).json({
					success: false,
					message: 'Failed to upload cover image',
					error: error.message,
				});
			}
		}

		// Update vendor with new images
		const updatedVendor = await Vendor.findOneAndUpdate(
			{ firebaseUid: firebaseUid },
			{
				$set: {
					images: updatedImages,
					updatedAt: new Date(),
				},
			},
			{ new: true, runValidators: true }
		);

		if (!updatedVendor) {
			return res.status(404).json({
				success: false,
				message: 'Failed to update vendor images',
			});
		}

		res.status(200).json({
			success: true,
			message: 'Vendor images updated successfully',
			data: {
				images: updatedImages,
				updatedFields: {
					profileImage: !!req.files.profileImage,
					coverImage: !!req.files.coverImage,
				},
				vendor: {
					id: updatedVendor._id,
					name: updatedVendor.name,
					images: updatedVendor.images,
				},
			},
		});
	} catch (error) {
		console.error('❌ Vendor images update error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to update vendor images',
			error: error.message,
		});
	}
};

module.exports = {
	getAllVendors,
	getVendorProfile,
	getCategoryBreakdown,
	getVendorById,
	updateVendorProfile,
	getVendorDashboard,
	updateVendorImages,
	debugVendorProfile,
	approveVendor,
	rejectVendor,
	getPendingVendors,
	getVendorPlan,
	getRecentActivities,
	getPerformanceMetrics,
	uploadPortfolioImages,
	deletePortfolioImage,

	//tags
	getAvailableTags,
	getPopularTags,
};
