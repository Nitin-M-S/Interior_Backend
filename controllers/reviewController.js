const Review = require('../models/Review');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');

const createReview = async (req, res) => {
	try {
		// ✅ Look for reviewer in both User and Vendor collections
		let reviewer = await User.findOne({ firebaseUid: req.user.uid });
		let reviewerType = 'user';

		// If not found in User collection, check Vendor collection
		if (!reviewer) {
			reviewer = await Vendor.findOne({ firebaseUid: req.user.uid });
			reviewerType = 'vendor';
		}

		if (!reviewer) {
			return res.status(404).json({
				success: false,
				message: 'Reviewer not found',
			});
		}

		const reviewData = {
			...req.body,
			userId: reviewer._id, // Works for both User and Vendor _id
			images: req.files ? req.files.map((file) => file.path) : [],
		};

		const review = new Review(reviewData);
		await review.save();

		// ✅ Update reviewer's reviews array (works for both collections)
		if (reviewer.reviews) {
			reviewer.reviews.push(review._id);
			await reviewer.save();
		}

		// Update vendor reviews and rating
		const vendor = await Vendor.findById(req.body.vendorId);
		if (vendor) {
			vendor.reviews.push(review._id);
			await vendor.save();
			await vendor.calculateRating();
		}

		// Update product reviews if provided
		if (req.body.productId) {
			const product = await Product.findById(req.body.productId);
			if (product) {
				product.reviews.push(review._id);
				await product.save();
				await product.calculateRating();
			}
		}

		res.status(201).json({
			success: true,
			message: 'Review created successfully',
			data: {
				review,
				reviewerType,
			},
		});
	} catch (error) {
		console.error('Create review error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getVendorReviews = async (req, res) => {
	try {
		const { vendorId } = req.params;
		const { page = 1, limit = 10 } = req.query;

		const reviews = await Review.find({ vendorId })
			.populate('userId', 'name profileImage')
			.populate('productId', 'name')
			.sort({ createdAt: -1 })
			.limit(limit * 1)
			.skip((page - 1) * limit);

		const total = await Review.countDocuments({ vendorId });

		res.json({
			reviews,
			totalPages: Math.ceil(total / limit),
			currentPage: parseInt(page),
			total,
		});
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const getProductReviews = async (req, res) => {
	try {
		const { productId } = req.params;
		const { page = 1, limit = 10 } = req.query;

		const reviews = await Review.find({ productId })
			.populate('userId', 'name profileImage')
			.sort({ createdAt: -1 })
			.limit(limit * 1)
			.skip((page - 1) * limit);

		const total = await Review.countDocuments({ productId });

		res.json({
			reviews,
			totalPages: Math.ceil(total / limit),
			currentPage: parseInt(page),
			total,
		});
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const getUserReviews = async (req, res) => {
	try {
		// ✅ Look in both collections
		let reviewer = await User.findOne({ firebaseUid: req.user.uid });

		if (!reviewer) {
			reviewer = await Vendor.findOne({ firebaseUid: req.user.uid });
		}

		if (!reviewer) {
			return res.status(404).json({
				success: false,
				message: 'Reviewer not found',
			});
		}

		const reviews = await Review.find({ userId: reviewer._id })
			.populate('vendorId', 'name title')
			.populate('productId', 'name')
			.sort({ createdAt: -1 });

		res.json({
			success: true,
			data: { reviews },
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const updateReview = async (req, res) => {
	try {
		// ✅ Look in both collections
		let reviewer = await User.findOne({ firebaseUid: req.user.uid });

		if (!reviewer) {
			reviewer = await Vendor.findOne({ firebaseUid: req.user.uid });
		}

		if (!reviewer) {
			return res.status(404).json({
				success: false,
				message: 'Reviewer not found',
			});
		}

		const review = await Review.findOne({
			_id: req.params.id,
			userId: reviewer._id,
		});

		if (!review) {
			return res.status(404).json({
				success: false,
				message: 'Review not found or unauthorized',
			});
		}

		Object.keys(req.body).forEach((key) => {
			if (req.body[key] !== undefined) {
				review[key] = req.body[key];
			}
		});

		if (req.files) {
			review.images = req.files.map((file) => file.path);
		}

		await review.save();

		res.json({
			success: true,
			message: 'Review updated successfully',
			data: { review },
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const deleteReview = async (req, res) => {
	try {
		// ✅ Look in both collections
		let reviewer = await User.findOne({ firebaseUid: req.user.uid });

		if (!reviewer) {
			reviewer = await Vendor.findOne({ firebaseUid: req.user.uid });
		}

		if (!reviewer) {
			return res.status(404).json({
				success: false,
				message: 'Reviewer not found',
			});
		}

		const review = await Review.findOne({
			_id: req.params.id,
			userId: reviewer._id,
		});

		if (!review) {
			return res.status(404).json({
				success: false,
				message: 'Review not found or unauthorized',
			});
		}

		await Review.findByIdAndDelete(req.params.id);
		if (reviewer.reviews) {
			reviewer.reviews.pull(req.params.id);
			await reviewer.save();
		}

		res.json({
			success: true,
			message: 'Review deleted successfully',
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getPendingReviews = async (req, res) => {
	try {
		const reviews = await Review.find({ status: 'pending' })
			.populate('userId', 'name email')
			.populate('vendorId', 'name title')
			.populate('productId', 'name')
			.sort({ createdAt: -1 });

		res.json({ reviews });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const approveReview = async (req, res) => {
	try {
		const review = await Review.findById(req.params.id);
		if (!review) {
			return res.status(404).json({ message: 'Review not found' });
		}

		review.status = 'approved';
		await review.save();

		res.json({ message: 'Review approved successfully', review });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const rejectReview = async (req, res) => {
	try {
		const review = await Review.findById(req.params.id);
		if (!review) {
			return res.status(404).json({ message: 'Review not found' });
		}

		review.status = 'rejected';
		review.adminComment = req.body.adminComment || '';
		await review.save();

		res.json({ message: 'Review rejected successfully', review });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

// Add these new functions to your existing reviewController.js

const getMyReviews = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const { page = 1, limit = 10, status, rating, productId } = req.query;

		const query = { vendorId: vendor._id };

		if (status) query.status = status;
		if (rating) query.rating = parseInt(rating);
		if (productId) query.productId = productId;

		const reviews = await Review.find(query)
			.populate('userId', 'name profileImage')
			.populate('productId', 'name thumbnailImage')
			.sort({ createdAt: -1 })
			.limit(limit * 1)
			.skip((page - 1) * limit);

		const total = await Review.countDocuments(query);

		res.json({
			success: true,
			data: {
				reviews,
				pagination: {
					totalPages: Math.ceil(total / limit),
					currentPage: parseInt(page),
					total,
				},
			},
		});
	} catch (error) {
		console.error('Get my reviews error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getMyReviewStats = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const totalReviews = await Review.countDocuments({ vendorId: vendor._id });
		const pendingReviews = await Review.countDocuments({
			vendorId: vendor._id,
			status: 'pending',
		});
		const approvedReviews = await Review.countDocuments({
			vendorId: vendor._id,
			status: 'approved',
		});

		// Calculate rating distribution
		const ratingDistribution = await Review.aggregate([
			{ $match: { vendorId: vendor._id } },
			{ $group: { _id: '$rating', count: { $sum: 1 } } },
			{ $sort: { _id: 1 } },
		]);

		// Calculate average rating
		const avgRatingResult = await Review.aggregate([
			{ $match: { vendorId: vendor._id } },
			{ $group: { _id: null, averageRating: { $avg: '$rating' } } },
		]);

		const averageRating =
			avgRatingResult.length > 0
				? avgRatingResult[0].averageRating.toFixed(1)
				: '0.0';

		res.json({
			success: true,
			data: {
				totalReviews,
				pendingReviews,
				approvedReviews,
				averageRating,
				ratingDistribution,
			},
		});
	} catch (error) {
		console.error('Get review stats error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const respondToReview = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const { response } = req.body;

		if (!response || response.trim().length === 0) {
			return res.status(400).json({
				success: false,
				message: 'Response text is required',
			});
		}

		const review = await Review.findOne({
			_id: req.params.id,
			vendorId: vendor._id,
		});

		if (!review) {
			return res.status(404).json({
				success: false,
				message: 'Review not found or unauthorized',
			});
		}

		review.vendorResponse = response.trim();
		review.responseDate = new Date();
		await review.save();

		res.json({
			success: true,
			message: 'Response added successfully',
			data: { review },
		});
	} catch (error) {
		console.error('Respond to review error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

module.exports = {
	createReview,
	getVendorReviews,
	getProductReviews,
	getUserReviews,
	updateReview,
	deleteReview,
	getPendingReviews,
	approveReview,
	rejectReview,
	getMyReviews,
	getMyReviewStats,
	respondToReview,
};
