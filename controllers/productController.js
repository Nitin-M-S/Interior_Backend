const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const Category = require('../models/Category');
const { validationResult } = require('express-validator');
const Review = require('../models/Review');
const Message = require('../models/Message');
const { cloudinary, getImageUrl, getVideoUrl } = require('../config/cloudinary');
const Order = require('../models/Order');
const fs = require('fs');

const {
	uploadImage,
	// uploadMultipleImages,
	uploadVideo,
	// uploadMultipleVideos,
	deleteImage,

	deleteVideo
} = require("../config/cloudinary");

const processMedia = (product) => {
	if (!product) return product;

	const productObj = product.toObject ? product.toObject() : product;

	const mediaOptions = {
		width: 300,
		height: 533,
		crop: 'fill',
		quality: 'auto',
		fetch_format: 'auto',
	};


	if (productObj.thumbnailImage) {
		if (typeof productObj.thumbnailImage === 'string') {
			if (productObj.thumbnailImage.startsWith('http')) {
				productObj.processedThumbnail = productObj.thumbnailImage;
			} else if (
				productObj.thumbnailImage.includes('/') &&
				!productObj.thumbnailImage.includes('.')
			) {
				productObj.processedThumbnail = getImageUrl(productObj.thumbnailImage, mediaOptions);
			} else {
				const publicId = productObj.thumbnailImage.replace(/\.[^/.]+$/, '');
				productObj.processedThumbnail = getImageUrl(`products/${publicId}`, mediaOptions);
			}
		}
		else if (productObj.thumbnailImage.url) {
			if (productObj.thumbnailImage.public_id) {
				productObj.processedThumbnail = getImageUrl(productObj.thumbnailImage.public_id, mediaOptions);
			} else {
				productObj.processedThumbnail = productObj.thumbnailImage.url;
			}
		}
	}

	if (productObj.gallery && Array.isArray(productObj.gallery)) {
		productObj.processedGallery = productObj.gallery.map((media) => {
			if (typeof media === 'string') {
				if (media.startsWith('http')) {
					return { type: 'image', url: media };
				} else if (media.includes('/') && !media.includes('.')) {
					return { type: 'image', url: getImageUrl(media, mediaOptions) };
				} else {
					const publicId = media.replace(/\.[^/.]+$/, '');
					return { type: 'image', url: getImageUrl(`products/gallery/${publicId}`, mediaOptions) };
				}
			}
			if (typeof media === 'object' && media.url) {
				if (media.type === 'video') {
					return {
						type: 'video',
						url: getVideoUrl(media.public_id, mediaOptions),
						width: mediaOptions.width,
						height: mediaOptions.height,
						poster: media.thumbnailUrl
							? getImageUrl(media.thumbnailUrl, mediaOptions)
							: getImageUrl(media.public_id, mediaOptions),
					};
				}
				return {
					type: 'image',
					url: getImageUrl(media.public_id, mediaOptions),
				};
			}
			return { type: 'image', url: media };
		});
	}

	return productObj;
};

async function processUploadedGallery(files) {
	if (!files || !Array.isArray(files)) {
		return [];
	}

	const galleryItems = [];

	for (const file of files) {
		const fileBuffer = await fs.promises.readFile(file.path);
		const isVideo = file.mimetype.startsWith('video/');

		let upload;
		if (isVideo) {
			upload = await uploadVideo(
				fileBuffer,
				"products/gallery/videos",
				{ resource_type: "video" }
			);
		} else {
			upload = await uploadImage(
				fileBuffer,
				"products/gallery/images",
				{ resource_type: "image" }
			);
		}

		galleryItems.push({
			url: upload.secure_url,
			public_id: upload.public_id,
			type: isVideo ? 'video' : 'image',
		});
	}

	return galleryItems;
}

const createProduct = async (req, res) => {
	try {
		console.log('🔍 CONTROLLER: createProduct called');
		console.log('🔍 CONTROLLER: Incoming body:', req.body);

		let productData = { ...req.body };

		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(401).json({ success: false, message: 'Vendor not found' });
		}
		productData.vendorId = vendor._id;
		productData.vendorName = vendor.name;

		if (productData.consultationFee) {
			productData.consultationFee = Number(productData.consultationFee) || 0;
		}
		if (productData.priceRange) {
			productData.priceRange = {
				min: Number(productData.priceRange.min) || 0,
				max: Number(productData.priceRange.max) || 0,
				currency: productData.priceRange.currency || 'INR',
			};
		}

		productData.customizablePackages =
			productData.customizablePackages === 'true' ||
			productData.customizablePackages === true;

		productData.features = productData.features
			? Array.isArray(productData.features)
				? productData.features
				: [productData.features]
			: [];

		productData.tags = productData.tags
			? Array.isArray(productData.tags)
				? productData.tags
				: [productData.tags]
			: [];

		const validCategory = await Category.findOne({ title: productData.category, isActive: true });
		if (!validCategory) {
			return res.status(400).json({ success: false, message: 'Invalid category. Please select a valid category.' });
		}
		productData.category = validCategory.title;

		if (req.files?.thumbnail?.length) {
			const thumbFile = req.files.thumbnail[0];
			const fileBuffer = await fs.promises.readFile(thumbFile.path);
			const thumbUpload = await uploadImage(fileBuffer, 'products/thumbnail');
			productData.thumbnailImage = {
				url: thumbUpload.secure_url,
				public_id: thumbUpload.public_id,
				type: 'image',
			};
		}

		if (req.files?.gallery?.length) {
			const galleryItems = await processUploadedGallery(req.files.gallery);
			productData.gallery = galleryItems;
		}

		console.log('🔍 CONTROLLER: Final product data (before save):', productData);

		const product = new Product(productData);
		await product.save();

		const responseProduct = product.toObject();
		if (responseProduct.gallery) {
			responseProduct.gallery = responseProduct.gallery.map(item => ({
				...item,
				url: item.url,
			}));
		}

		console.log('✅ CONTROLLER: Product created & saved successfully');

		await Vendor.findByIdAndUpdate(productData.vendorId, {
			$push: { products: responseProduct._id }
		});

		res.status(201).json({
			success: true,
			message: 'Product created successfully',
			data: responseProduct,
		});
	} catch (error) {
		console.error('❌ Create product error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to create product',
			error: error.message,
		});
	}
};

const getAllProducts = async (req, res) => {
	try {
		const {
			page = 1,
			limit = 12,
			category,
			vendorId,
			priceMin,
			priceMax,
			rating,
			search,
			sort = 'createdAt',
			order = 'desc',
			city,
			state,
			style,
		} = req.query;

		const query = { status: 'active' };

		// 🔍 Filters
		if (category) query.category = category;
		if (vendorId) query.vendorId = vendorId;

		if (priceMin || priceMax) {
			query['priceRange.min'] = {};
			if (priceMin) query['priceRange.min'].$gte = parseFloat(priceMin);
			if (priceMax) query['priceRange.max'] = { $lte: parseFloat(priceMax) };
		}

		if (rating) query.rating = { $gte: parseFloat(rating) };
		if (city) query['location.cities'] = { $in: [city] };
		if (state) query['location.serviceableAreas'] = { $in: [state] };
		if (style) query.tags = { $in: [style] };

		if (search) {
			query.$or = [
				{ name: { $regex: search, $options: 'i' } },
				{ shortDescription: { $regex: search, $options: 'i' } },
				{ vendorName: { $regex: search, $options: 'i' } },
				{ tags: { $in: [new RegExp(search, 'i')] } },
			];
		}

		// 🔍 Sorting
		const sortOrder = order === 'desc' ? -1 : 1;
		const sortObj = { [sort]: sortOrder };

		// 🔍 Query DB
		const products = await Product.find(query)
			.sort(sortObj)
			.limit(parseInt(limit))
			.skip((page - 1) * limit)
			.populate('vendorId', 'name title rating location professionType images.profileImage')
			.populate('reviews', 'rating reviewText createdAt userId')
			.lean();

		const total = await Product.countDocuments(query);

		// ✅ Normalize gallery + thumbnail (not re-upload!)
		const processedProducts = products.map((product) => {
			if (product.thumbnailImage && product.thumbnailImage.url) {
				product.thumbnailImage = {
					...product.thumbnailImage,
					url: product.thumbnailImage.url,
				};
			}
			if (product.gallery && Array.isArray(product.gallery)) {
				product.gallery = product.gallery.map((item) => ({
					...item,
					url: item.url,
				}));
			}
			return product;
		});

		res.json({
			success: true,
			data: {
				products: processedProducts,
				totalPages: Math.ceil(total / limit),
				currentPage: parseInt(page),
				total,
			},
		});
	} catch (error) {
		console.error('❌ getAllProducts error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getProductById = async (req, res) => {
	try {
		const product = await Product.findById(req.params.id)
			.populate(
				'vendorId',
				'name title rating location professionType phone email'
			)
			.populate('reviews', 'rating reviewText createdAt userId')
			.lean();

		if (!product) {
			return res.status(404).json({
				success: false,
				message: 'Product not found',
			});
		}

		await Product.findByIdAndUpdate(req.params.id, {
			$inc:
				{ views: 1 }
		});

		if (product.thumbnailImage && product.thumbnailImage.url) {
			product.thumbnailImage = {
				...product.thumbnailImage,
				url: product.thumbnailImage.url,
			};
		}
		if (product.gallery && Array.isArray(product.gallery)) {
			product.gallery = product.gallery.map((item) => ({
				...item,
				url: item.url,
			}));
		}
		processedProduct = processMedia(product);
		res.json({
			success: true,
			data: { product: processedProduct },
		});
	} catch (error) {
		console.error('❌ getProductById error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const updateProduct = async (req, res) => {
	try {
		console.log('Update product called with:', req.body);
		console.log('Files received:', req.files);

		// 🔍 Find vendor
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({ success: false, message: 'Vendor not found' });
		}

		// 🔍 Find product belonging to this vendor
		const product = await Product.findOne({
			_id: req.params.id,
			vendorId: vendor._id,
		});
		if (!product) {
			return res.status(404).json({ success: false, message: 'Product not found or unauthorized' });
		}

		const originalThumbnail = product.thumbnailImage;
		const originalGallery = product.gallery || [];

		/* ---------------- THUMBNAIL ---------------- */
		if (req.files?.thumbnail?.length) {
			const thumbFile = req.files.thumbnail[0];
			const buffer = await fs.promises.readFile(thumbFile.path);

			const uploadRes = await uploadImage(buffer, 'products/thumbnail');

			// delete old from Cloudinary
			if (originalThumbnail?.public_id) {
				try {
					await deleteImage(originalThumbnail.public_id);
				} catch (e) {
					console.warn('Failed to delete old thumbnail:', e.message);
				}
			}

			product.thumbnailImage = {
				url: uploadRes.secure_url,
				public_id: uploadRes.public_id,
				type: 'image',
			};
		}

		/* ---------------- GALLERY ---------------- */
		if (req.files?.gallery?.length) {
			const uploadedGallery = await processUploadedGallery(req.files.gallery);

			// delete old gallery items
			for (const item of originalGallery) {
				if (item.public_id) {
					try {
						if (item.type === 'video') {
							await deleteVideo(item.public_id);
						} else {
							await deleteImage(item.public_id);
						}
					} catch (e) {
						console.warn(`Failed to delete gallery media ${item.public_id}:`, e.message);
					}
				}
			}

			product.gallery = uploadedGallery;
		}

		/* ---------------- ALLOWED FIELDS ---------------- */
		const allowedFields = [
			"name",
			"category",
			"priceRange",
			"shortDescription",
			"fullDescription",
			"features",
			"exclusions",
			"serviceAvailability",
			"consultationFee",
			"customizablePackages",
			"materialsUsed",
			"dimensions",
			"durationEstimate",
			"availableColors",
			"productFeatures",
			"tags",
			"location",
			"status",
		];

		for (const key of Object.keys(req.body)) {
			if (allowedFields.includes(key)) {
				product[key] = req.body[key];
			}
		}

		/* ---------------- NORMALIZATION ---------------- */
		if (product.priceRange) {
			if (typeof product.priceRange.min === 'string') product.priceRange.min = parseFloat(product.priceRange.min);
			if (typeof product.priceRange.max === 'string') product.priceRange.max = parseFloat(product.priceRange.max);
			if (!product.priceRange.currency) product.priceRange.currency = 'INR';
		}
		if (typeof product.consultationFee === 'string') {
			product.consultationFee = parseFloat(product.consultationFee);
		}
		if (typeof product.customizablePackages === 'string') {
			product.customizablePackages = product.customizablePackages === 'true';
		}

		// normalize array-like fields
		product.features = product.features
			? Array.isArray(product.features)
				? product.features
				: [product.features]
			: [];
		product.tags = product.tags
			? Array.isArray(product.tags)
				? product.tags
				: [product.tags]
			: [];

		await product.save();
		const responseProduct = product.toObject();

		res.json({
			success: true,
			message: 'Product updated successfully',
			data: processMedia(responseProduct),
		});

	} catch (error) {
		console.error('❌ Error in updateProduct:', error);

		if (error.name === 'ValidationError') {
			const errors = Object.values(error.errors).map(err => `${err.path}: ${err.message}`);
			return res.status(400).json({
				success: false,
				message: 'Validation failed',
				errors,
			});
		}

		res.status(500).json({
			success: false,
			message: 'Failed to update product',
			error: error.message,
		});
	}
};

const deleteProduct = async (req, res) => {
	try {
		// 🔍 Find vendor
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({ success: false, message: 'Vendor not found' });
		}

		// 🔍 Find product owned by vendor
		const product = await Product.findOne({
			_id: req.params.id,
			vendorId: vendor._id,
		});
		if (!product) {
			return res.status(404).json({
				success: false,
				message: 'Product not found or unauthorized',
			});
		}

		/* ---------------- CLEANUP CLOUDINARY ---------------- */
		// Thumbnail
		if (product.thumbnailImage?.public_id) {
			try {
				await deleteImage(product.thumbnailImage.public_id);
				console.log(`🗑️ Deleted thumbnail: ${product.thumbnailImage.public_id}`);
			} catch (e) {
				console.warn(`⚠️ Failed to delete thumbnail ${product.thumbnailImage.public_id}:`, e.message);
			}
		}

		// Gallery
		if (product.gallery && Array.isArray(product.gallery)) {
			for (const item of product.gallery) {
				if (item.public_id) {
					try {
						if (item.type === 'video') {
							await deleteVideo(item.public_id);
						} else {
							await deleteImage(item.public_id);
						}
						console.log(`🗑️ Deleted gallery item: ${item.public_id}`);
					} catch (e) {
						console.warn(`⚠️ Failed to delete gallery item ${item.public_id}:`, e.message);
					}
				}
			}
		}

		/* ---------------- REMOVE PRODUCT ---------------- */
		await Product.findByIdAndDelete(product._id);

		// Remove from vendor's products array
		vendor.products.pull(product._id);
		await vendor.save();

		res.json({ success: true, message: 'Product deleted successfully' });
	} catch (error) {
		console.error('❌ Error in deleteProduct:', error);
		res.status(500).json({ success: false, message: 'Server error', error: error.message });
	}
};

const getVendorProducts = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const {
			page = 1,
			limit = 10,
			status,
			sort = 'createdAt',
			order = 'desc',
		} = req.query;
		const query = { vendorId: vendor._id };

		if (status) query.status = status;

		const products = await Product.find(query)
			.sort({ [sort]: order === 'desc' ? -1 : 1 })
			.limit(limit * 1)
			.skip((page - 1) * limit)
			.populate('reviews', 'rating reviewText createdAt userId');

		const total = await Product.countDocuments(query);

		const processedProducts = products.map((product) =>
			processMedia(product)
		);

		res.json({
			success: true,
			data: {
				products: processedProducts,
				totalPages: Math.ceil(total / limit),
				currentPage: parseInt(page),
				total,
			},
		});
	} catch (error) {
		console.error('Get vendor products error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getProductCategories = async (req, res) => {
	try {
		const categories = [
			'Kitchen',
			'Bedroom',
			'Living Room',
			'Bathroom',
			'Office',
			'Dining Room',
			'Balcony',
			'Pooja Room',
		];
		res.json({ categories });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const getCategories = async (req, res) => {
	try {
		const categories = [
			'Kitchen Design',
			'Living Room Design',
			'Bedroom Design',
			'Bathroom Design',
			'Office Design',
			'Full Home Design',
			'Consultation',
			'3D Visualization',
			'Interior Architecture',
			'Furniture Design',
		];

		res.json({
			success: true,
			categories: categories,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: 'Failed to fetch categories',
			error: error.message,
		});
	}
};

const getVendorDashboardStats = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({ message: 'Vendor not found' });
		}

		const totalProducts = await Product.countDocuments({
			vendorId: vendor._id,
		});
		const totalReviews = await Review.countDocuments({ vendorId: vendor._id });
		const totalMessages = await Message.countDocuments({
			vendorId: vendor._id,
		});
		const totalOrders = await Order.countDocuments({ vendorId: vendor._id });

		const products = await Product.find({ vendorId: vendor._id });
		const totalViews = products.reduce(
			(sum, product) => sum + (product.views || 0),
			0
		);

		res.json({
			totalProducts,
			totalReviews,
			totalMessages,
			totalOrders,
			totalViews,
			averageRating: vendor.rating || 0,
		});
	} catch (error) {
		console.error('Dashboard stats error:', error);
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const getMyTopProducts = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const { metric = 'views', limit = 10 } = req.query;

		let sortField = 'views';
		if (metric === 'rating') sortField = 'rating';
		if (metric === 'orders') sortField = 'orderCount';

		const products = await Product.find({
			vendorId: vendor._id,
			status: 'active',
		})
			.sort({ [sortField]: -1 })
			.limit(parseInt(limit))
			.populate('reviews', 'rating');

		// ✅ FIXED: Process images for all products
		const processedProducts = products.map((product) =>
			processMedia(product)
		);

		res.json({
			success: true,
			data: { products: processedProducts },
		});
	} catch (error) {
		console.error('Get top products error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const toggleProductStatus = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const { isActive } = req.body;

		const product = await Product.findOne({
			_id: req.params.id,
			vendorId: vendor._id,
		});

		if (!product) {
			return res.status(404).json({
				success: false,
				message: 'Product not found or unauthorized',
			});
		}

		product.status = isActive ? 'active' : 'inactive';
		await product.save();

		res.json({
			success: true,
			message: `Product ${isActive ? 'activated' : 'deactivated'} successfully`,
			data: { product: processMedia(product) },
		});
	} catch (error) {
		console.error('Toggle product status error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getProductAnalytics = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const { period = 'month' } = req.query;
		const productId = req.params.id;

		const product = await Product.findOne({
			_id: productId,
			vendorId: vendor._id,
		});

		if (!product) {
			return res.status(404).json({
				success: false,
				message: 'Product not found or unauthorized',
			});
		}

		// Calculate date range based on period
		const now = new Date();
		let startDate;

		switch (period) {
			case 'week':
				startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
				break;
			case 'month':
				startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
				break;
			case 'year':
				startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
				break;
			default:
				startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
		}

		const analytics = {
			views: product.views || 0,
			rating: product.rating || 0,
			reviewCount: product.reviews ? product.reviews.length : 0,
			// Add more analytics as needed
		};

		res.json({
			success: true,
			data: analytics,
		});
	} catch (error) {
		console.error('Get product analytics error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const bulkUpdateProducts = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const { productIds, updateData } = req.body;

		if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
			return res.status(400).json({
				success: false,
				message: 'Product IDs array is required',
			});
		}

		const result = await Product.updateMany(
			{
				_id: { $in: productIds },
				vendorId: vendor._id,
			},
			updateData
		);

		res.json({
			success: true,
			message: `${result.modifiedCount} products updated successfully`,
			data: { modifiedCount: result.modifiedCount },
		});
	} catch (error) {
		console.error('Bulk update products error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

module.exports = {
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
	processMedia,
	processUploadedGallery
	// processProductImages,
};
