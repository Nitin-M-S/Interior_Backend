const User = require('../models/User');
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const { validationResult } = require('express-validator');
const { uploadImage, getImageUrl } = require('../config/cloudinary');
const getUserProfile = async (req, res) => {
	try {
		const user = await User.findOne({ firebaseUid: req.user.uid })
			.populate('favorites', 'name thumbnailImage priceRange vendorName')
			.populate('reviews', 'rating reviewText vendorId createdAt')
			.populate('orders', 'orderNumber status totalAmount createdAt');

		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		// ✅ Process profile image URL using Cloudinary helper
		const processedUser = {
			...user.toObject(),
			profileImageUrl: user.profileImage
				? getImageUrl(user.profileImage, {
						width: 300,
						height: 300,
						crop: 'fill',
						quality: 'auto',
						fetch_format: 'auto',
				  })
				: null,
			originalProfileImage: user.profileImage, // Keep original for reference
		};

		res.json({ user: processedUser });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const updateUserProfile = async (req, res) => {
	try {
		const errors = validationResult(req);
		if (!errors.isEmpty()) {
			return res.status(400).json({ errors: errors.array() });
		}

		const user = await User.findOne({ firebaseUid: req.user.uid });
		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		// ✅ Handle text fields from req.body
		const allowedFields = [
			'name',
			'phone',
			'gender',
			'dob',
			'address',
			'city',
			'state',
			'pincode',
			'country',
		];

		Object.keys(req.body).forEach((key) => {
			if (allowedFields.includes(key)) {
				user[key] = req.body[key];
			}
		});

		// ✅ Handle file upload for profile image
		if (req.files && req.files.profileImage && req.files.profileImage[0]) {
			try {
				console.log('📤 Uploading profile image to Cloudinary...');
				const imageResult = await uploadImage(
					req.files.profileImage[0].buffer,
					'user-profiles' // Specific folder for user profiles
				);

				// ✅ Store the Cloudinary public_id (not the full URL)
				user.profileImage = imageResult.public_id;
				console.log(
					'✅ Profile image uploaded successfully:',
					imageResult.public_id
				);
			} catch (error) {
				console.error('❌ Profile image upload error:', error);
				return res.status(500).json({
					message: 'Failed to upload profile image',
					error: error.message,
				});
			}
		}

		await user.save();

		const processedUser = {
			...user.toObject(),
			profileImageUrl: user.profileImage
				? getImageUrl(user.profileImage, {
						width: 300,
						height: 300,
						crop: 'fill',
						quality: 'auto',
						fetch_format: 'auto',
				  })
				: null,
			originalProfileImage: user.profileImage,
		};

		res.json({
			message: 'Profile updated successfully',
			user: processedUser,
		});
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const addToFavorites = async (req, res) => {
	try {
		const { productId } = req.body;
		const user = await User.findOne({ firebaseUid: req.user.uid });

		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		const product = await Product.findById(productId);
		if (!product) {
			return res.status(404).json({ message: 'Product not found' });
		}

		if (user.favorites.includes(productId)) {
			return res.status(400).json({ message: 'Product already in favorites' });
		}

		user.favorites.push(productId);
		await user.save();

		res.json({ message: 'Product added to favorites' });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const removeFromFavorites = async (req, res) => {
	try {
		const { productId } = req.params;
		const user = await User.findOne({ firebaseUid: req.user.uid });

		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		user.favorites.pull(productId);
		await user.save();

		res.json({ message: 'Product removed from favorites' });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const getFavorites = async (req, res) => {
	try {
		const user = await User.findOne({ firebaseUid: req.user.uid }).populate({
			path: 'favorites',
			populate: {
				path: 'vendorId',
				select: 'name title rating',
			},
		});

		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		res.json({ favorites: user.favorites });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const getUserDashboard = async (req, res) => {
	try {
		const user = await User.findOne({ firebaseUid: req.user.uid });

		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		const Message = require('../models/Message');
		const Order = require('../models/Order');
		const Review = require('../models/Review');

		const stats = {
			favoritesCount: user.favorites.length,
			reviewsCount: user.reviews.length,
			messagesCount: await Message.countDocuments({ userId: user._id }),
			ordersCount: await Order.countDocuments({ userId: user._id }),
		};

		const recentOrders = await Order.find({ userId: user._id })
			.sort({ createdAt: -1 })
			.limit(5)
			.populate('vendorId', 'name title')
			.populate('productId', 'name thumbnailImage');

		const recentReviews = await Review.find({ userId: user._id })
			.sort({ createdAt: -1 })
			.limit(3)
			.populate('vendorId', 'name title');

		res.json({
			user,
			stats,
			recentOrders,
			recentReviews,
		});
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const deleteUserAccount = async (req, res) => {
	try {
		const user = await User.findOne({ firebaseUid: req.user.uid });

		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		// Delete user's reviews
		await Review.deleteMany({ userId: user._id });

		// Delete user's messages
		await Message.deleteMany({ userId: user._id });

		// Delete user's orders (or mark as deleted)
		await Order.updateMany(
			{ userId: user._id },
			{ $set: { 'customerInfo.name': 'Deleted User' } }
		);

		// Delete user account
		await User.findByIdAndDelete(user._id);

		res.json({ message: 'User account deleted successfully' });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

module.exports = {
	getUserProfile,
	updateUserProfile,
	addToFavorites,
	removeFromFavorites,
	getFavorites,
	getUserDashboard,
	deleteUserAccount,
};
