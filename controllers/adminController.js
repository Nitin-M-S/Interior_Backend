const User = require('../models/User');
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Admin = require('../models/Admin');
const fs = require("fs")
const { uploadVideo, getVideoUrl, deleteImage, getImageUrl, uploadImage } = require('../config/cloudinary');
const { INTERIOR_TAGS } = require('../models/Product');
const firebaseConfig = require('../config/firebase');
const admin = firebaseConfig.admin;
const { processMedia, processUploadedGallery } = require(`../controllers/productController`)

const verifyFirebaseAdmin = () => {
	try {
		if (!admin) {
			throw new Error('Firebase admin not imported');
		}
		if (!admin.auth) {
			throw new Error('Firebase auth not available');
		}
		if (admin.apps.length === 0) {
			throw new Error('Firebase not initialized');
		}
		console.log('✅ Firebase admin verification passed');
		return true;
	} catch (error) {
		console.error('❌ Firebase admin verification failed:', error.message);
		throw error;
	}
};

// ============= DASHBOARD STATS =============
const getDashboardStats = async (req, res) => {
	try {
		const stats = {
			totalUsers: await User.countDocuments(),
			totalVendors: await Vendor.countDocuments(),
			totalProducts: await Product.countDocuments(),
			totalOrders: await Order.countDocuments(),
			pendingVendors: await Vendor.countDocuments({ status: 'pending' }),
			activeUsers: await User.countDocuments({ status: 'active' }),
		};

		res.json({
			success: true,
			data: stats,
		});
	} catch (error) {
		console.error('Get dashboard stats error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

// Enhanced admin stats (from new controller)
const getAdminStats = async (req, res) => {
	try {
		const totalVendors = await Vendor.countDocuments();
		const activeVendors = await Vendor.countDocuments({ status: 'active' });
		const pendingVendors = await Vendor.countDocuments({ status: 'pending' });
		const totalProducts = await Product.countDocuments();
		const totalCategories = await Category.countDocuments();
		const totalUsers = await User.countDocuments();
		const totalOrders = await Order.countDocuments();

		// Calculate growth (mock data - you can implement real calculation)
		const previousPeriod = {
			vendors: Math.floor(totalVendors * 0.9),
			products: Math.floor(totalProducts * 0.85),
			categories: Math.floor(totalCategories * 0.95),
			users: Math.floor(totalUsers * 0.92),
			orders: Math.floor(totalOrders * 0.88),
		};

		res.json({
			success: true,
			data: {
				totalVendors,
				activeVendors,
				pendingVendors,
				totalProducts,
				totalCategories,
				totalUsers,
				totalOrders,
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

// ============= VENDOR MANAGEMENT =============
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

const createVendor = async (req, res) => {
	try {
		const vendorData = {
			...req.body,
			status: 'active', // Admin-created vendors are active by default
			isVerified: true,
		};

		const vendor = new Vendor(vendorData);
		await vendor.save();

		res.status(201).json({
			success: true,
			message: 'Vendor created successfully',
			data: { vendor },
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

// ============= VENDOR CATEGORY MANAGEMENT =============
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

// ============= USER MANAGEMENT =============
const manageUsers = async (req, res) => {
	try {
		const { page = 1, limit = 10, status } = req.query;
		const query = status ? { status } : {};

		const users = await User.find(query)
			.sort({ createdAt: -1 })
			.limit(limit * 1)
			.skip((page - 1) * limit);

		const total = await User.countDocuments(query);

		res.json({
			success: true,
			data: {
				users,
				totalPages: Math.ceil(total / limit),
				currentPage: parseInt(page),
				total,
			},
		});
	} catch (error) {
		console.error('Manage users error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getAllUsers = async (req, res) => {
	try {
		const { page = 1, limit = 10, status, search } = req.query;

		const query = {};
		if (status) query.status = status;
		if (search) {
			query.$or = [
				{ name: { $regex: search, $options: 'i' } },
				{ email: { $regex: search, $options: 'i' } },
			];
		}

		const users = await User.find(query)
			.sort({ createdAt: -1 })
			.limit(limit * 1)
			.skip((page - 1) * limit)
			.select('-firebaseUid'); // Don't expose Firebase UID

		const total = await User.countDocuments(query);

		res.json({
			success: true,
			data: {
				users,
				totalPages: Math.ceil(total / limit),
				currentPage: parseInt(page),
				total,
			},
		});
	} catch (error) {
		console.error('Get all users error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch users',
			error: error.message,
		});
	}
};

const getUserById = async (req, res) => {
	try {
		const user = await User.findById(req.params.userId)
			.select('-firebaseUid')
			.populate('favorites', 'name')
			.populate('reviews', 'rating reviewText');

		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found',
			});
		}

		res.json({
			success: true,
			data: { user },
		});
	} catch (error) {
		console.error('Get user by ID error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch user',
			error: error.message,
		});
	}
};

const updateUserStatus = async (req, res) => {
	try {
		const { userId } = req.params;
		const { status } = req.body;

		const validStatuses = ['active', 'inactive', 'suspended'];
		if (!validStatuses.includes(status)) {
			return res.status(400).json({
				success: false,
				message: 'Invalid status value',
			});
		}

		const user = await User.findById(userId);
		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found',
			});
		}

		user.status = status;
		await user.save();

		res.json({
			success: true,
			message: `User status updated to ${status}`,
			data: { user },
		});
	} catch (error) {
		console.error('Update user status error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to update user status',
			error: error.message,
		});
	}
};

// Add this function to your existing adminController.js file
const adminGetCategoriesWithVendor = async (req, res) => {
	try {
		const { type, isActive = true } = req.query;

		// Build match conditions
		const match = { isActive };
		if (type) match.type = type;
		// Include both platform and vendor categories
		match.categoryType = { $in: ['platform', 'vendor'] };

		// Pull categories + join vendor data
		const categories = await Category.aggregate([
			{ $match: match },
			{
				$lookup: {
					from: 'vendors',
					localField: 'vendorId',
					foreignField: '_id',
					as: 'vendor',
				},
			},
			{ $unwind: { path: '$vendor', preserveNullAndEmptyArrays: true } },
			{
				$project: {
					title: 1,
					description: 1,
					imageUrl: 1,
					type: 1,
					isActive: 1,
					categoryType: 1,
					createdAt: 1,
					vendorId: 1,
					vendorName: '$vendor.name',
					vendorEmail: '$vendor.email',
				},
			},
			{ $sort: { displayOrder: 1, title: 1 } },
		]);

		// Add product count + processed image URL
		const enriched = await Promise.all(
			categories.map(async (cat) => {
				const designs = await Product.countDocuments({
					category: cat.title,
					status: 'active',
				});

				return {
					...cat,
					designs,
					processedImageUrl: cat.imageUrl
						? getImageUrl(cat.imageUrl, {
							width: 400,
							height: 300,
							crop: 'fill',
							quality: 'auto',
							fetch_format: 'auto',
						})
						: null,
				};
			})
		);

		res.json({ success: true, data: enriched });
	} catch (err) {
		console.error('Admin get-categories-with-vendor error:', err);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch categories with vendor data',
			error: err.message,
		});
	}
};
// ============= ADMIN CATEGORY MANAGEMENT =============
const updateCategory = async (req, res) => {
	try {
		const { categoryId } = req.params;
		const { title, description, type, isActive } = req.body;

		// Find the category
		const category = await Category.findById(categoryId);
		if (!category) {
			return res.status(404).json({
				success: false,
				message: 'Category not found',
			});
		}

		// Prepare update data
		const updateData = {
			title: title || category.title,
			description: description || category.description,
			type: type || category.type,
			isActive: isActive !== undefined ? isActive : category.isActive,
		};

		// Handle image upload if provided
		let imagePublicId = category.imageUrl;
		if (req.file) {
			try {
				const { uploadImage, deleteImage } = require('../config/cloudinary');

				// Delete old image if exists
				if (category.imageUrl) {
					await deleteImage(category.imageUrl);
				}

				// Upload new image
				const result = await uploadImage(req.file.buffer, 'categories');
				imagePublicId = result.public_id;
			} catch (uploadError) {
				console.error('Cloudinary upload error:', uploadError);
				return res.status(500).json({
					success: false,
					message: 'Failed to upload image',
				});
			}
		}

		updateData.imageUrl = imagePublicId;

		// Update category
		const updatedCategory = await Category.findByIdAndUpdate(
			categoryId,
			updateData,
			{ new: true, runValidators: true }
		);

		// Process image URL for response
		const categoryObj = updatedCategory.toObject();
		if (categoryObj.imageUrl) {
			categoryObj.processedImageUrl = getImageUrl(categoryObj.imageUrl, {
				width: 400,
				height: 300,
				crop: 'fill',
				quality: 'auto',
				fetch_format: 'auto',
			});
		}

		res.json({
			success: true,
			message: 'Category updated successfully',
			data: categoryObj,
		});
	} catch (error) {
		console.error('Update category error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to update category',
			error: error.message,
		});
	}
};
// ============= PRODUCT MANAGEMENT =============

const adminGetAllProducts = async (req, res) => {
	try {
		const {
			page = 1,
			limit = 12,
			search,
			vendorId,
			category,
			status,
			priceMin,
			priceMax,
			rating,
			city,
			state,
			style,
			sort = "createdAt",
			order = "desc",
		} = req.query;

		// Build base query
		const query = {};
		if (search && search.trim()) {
			const searchRegex = new RegExp(search.trim(), "i");
			query.$or = [
				{ name: searchRegex },
				{ shortDescription: searchRegex },
				{ fullDescription: searchRegex },
				{ vendorName: searchRegex },
				{ category: searchRegex },
				{ tags: { $in: [searchRegex] } },
			];
		}
		if (vendorId && vendorId !== "all") query.vendorId = vendorId;
		if (category && category !== "all") query.category = category;
		if (status && status !== "all") query.status = status;
		if (priceMin || priceMax) {
			query["priceRange.min"] = {};
			if (priceMin) query["priceRange.min"].$gte = parseFloat(priceMin);
			if (priceMax) query["priceRange.max"] = { $lte: parseFloat(priceMax) };
		}
		if (rating) query.rating = { $gte: parseFloat(rating) };
		if (city) query["location.cities"] = { $in: [city] };
		if (state) query["location.serviceableAreas"] = { $in: [state] };
		if (style) query.tags = { $in: [style] };

		// Sorting
		const sortOrder = order === "desc" ? -1 : 1;
		const sortObj = { [sort]: sortOrder };

		// Query total count before pagination
		const total = await Product.countDocuments(query);

		// Fetch products with pagination, vendor and review population
		const products = await Product.find(query)
			.populate("vendorId", "name email phone status professionType")
			.populate("reviews", "rating reviewText createdAt userId")
			.sort(sortObj)
			.limit(parseInt(limit))
			.skip((parseInt(page) - 1) * parseInt(limit))
			.lean();

		// Process media URLs for each product (thumbnail, gallery) using your processMedia utility
		const processedProducts = products.map((product) => processMedia(product));

		// Calculate stats by product status for filtering overview
		const [activeCount, inactiveCount, draftCount] = await Promise.all([
			Product.countDocuments({ ...query, status: "active" }),
			Product.countDocuments({ ...query, status: "inactive" }),
			Product.countDocuments({ ...query, status: "draft" }),
		]);

		// Prepare response payload
		const response = {
			success: true,
			data: {
				products: processedProducts,
				total,
				page: parseInt(page),
				limit: parseInt(limit),
				totalPages: Math.ceil(total / parseInt(limit)),
				hasMore: parseInt(page) * parseInt(limit) < total,
				stats: {
					total,
					active: activeCount,
					inactive: inactiveCount,
					draft: draftCount,
				},
			},
		};

		console.log("📦 Admin products response summary:", {
			productsCount: processedProducts.length,
			total,
			page,
			hasMore: response.data.hasMore,
			stats: response.data.stats,
		});

		return res.json(response);
	} catch (error) {
		console.error("❌ Admin getAllProducts error:", error);
		res.status(500).json({
			success: false,
			message: "Failed to fetch products",
			error: error.message,
		});
	}
};


const adminGetProductById = async (req, res) => {
	try {
		const product = await Product.findById(req.params.productId)
			.populate('vendorId', 'name email professionType location')
			.populate('reviews', 'rating reviewText userName createdAt');

		if (!product) {
			return res.status(404).json({
				success: false,
				message: 'Product not found',
			});
		}

		const productObj = product.toObject();

		// Process images
		if (productObj.images && productObj.images.length > 0) {
			productObj.processedImages = productObj.images.map((img) =>
				getImageUrl(img, {
					width: 800,
					height: 600,
					crop: 'fill',
					quality: 'auto',
				})
			);
		}

		res.json({
			success: true,
			data: productObj,
		});
	} catch (error) {
		console.error('Admin get product by ID error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch product',
			error: error.message,
		});
	}
};

const adminCreateProduct = async (req, res) => {
	try {
		console.log("🔍 CONTROLLER: adminCreateProduct called");
		console.log("🔍 CONTROLLER: Incoming body:", req.body);
		console.log("🔍 CONTROLLER: Request files:", req.files);

		let productData = { ...req.body };

		if (productData.tags) {
			if (typeof productData.tags === "string") {
				try {
					productData.tags = JSON.parse(productData.tags);
				} catch {
					productData.tags = [productData.tags];
				}
			}
			if (!Array.isArray(productData.tags)) {
				productData.tags = [productData.tags];
			}
		} else {
			productData.tags = [];
		}

		// Validate vendorId and set vendorName
		if (productData.vendorId) {
			const vendor = await Vendor.findById(productData.vendorId).select("name");
			if (!vendor) {
				return res.status(400).json({ success: false, message: "Invalid vendorId: vendor not found" });
			}
			productData.vendorName = vendor.name;
		} else {
			return res.status(400).json({ success: false, message: "vendorId is required" });
		}

		// Upload thumbnail (if file is provided)
		if (req.files?.thumbnail?.length) {
			const thumbFile = req.files.thumbnail[0];
			const fileBuffer = await fs.promises.readFile(thumbFile.path);
			const thumbUpload = await uploadImage(fileBuffer, "products/thumbnail");
			productData.thumbnailImage = {
				url: thumbUpload.secure_url,
				public_id: thumbUpload.public_id,
				type: "image",
			};
			console.log("✅ Thumbnail uploaded to Cloudinary:", thumbUpload.public_id);
		}

		if (req.files?.gallery?.length) {
			const galleryItems = await processUploadedGallery(req.files.gallery);
			productData.gallery = galleryItems;
			console.log("✅ Gallery uploaded:", galleryItems.map(item => item.public_id || item.url));
		}

		if (productData.priceRange) {
			productData.priceRange.min = Number(productData.priceRange.min) || 0;
			productData.priceRange.max = Number(productData.priceRange.max) || 0;
			if (!productData.priceRange.currency) productData.priceRange.currency = "INR";
		}
		if (productData.consultationFee) {
			productData.consultationFee = Number(productData.consultationFee) || 0;
		}
		productData.customizablePackages = productData.customizablePackages === "true" || productData.customizablePackages === true;

		console.log("🔍 CONTROLLER: Final product data before save:", productData);

		// Save product
		const product = new Product(productData);
		await product.save();

		// Process media urls for response
		const responseProduct = processMedia(product);

		console.log("✅ CONTROLLER: Product created & saved successfully");
		await Vendor.findByIdAndUpdate(productData.vendorId, {
			$push: { products: responseProduct._id }
		});

		res.status(201).json({
			success: true,
			message: "Product created successfully",
			data: responseProduct,
		});
	} catch (error) {
		console.error("❌ Create product error:", error);

		if (error.name === "ValidationError") {
			const errors = Object.values(error.errors).map((err) => ({
				field: err.path,
				message: err.message,
				value: err.value,
			}));
			return res.status(400).json({
				success: false,
				message: "Validation failed",
				errors: errors.map((e) => `${e.field}: ${e.message}`),
				validationDetails: errors,
				receivedData: req.body,
			});
		}

		res.status(500).json({
			success: false,
			message: "Failed to create product",
			error: error.message,
		});
	}
};

const adminUpdateProduct = async (req, res) => {
	try {
		const { productId } = req.params;

		console.log("📝 Updating Product:", productId);

		// 🔍 Find product
		const product = await Product.findById(productId).populate("vendorId", "name email");
		if (!product) {
			return res.status(404).json({
				success: false,
				message: "Product not found",
			});
		}

		if (req.files?.thumbnail?.length) {
			const thumbFile = req.files.thumbnail[0];
			const buffer = await fs.promises.readFile(thumbFile.path);

			const uploadRes = await uploadImage(buffer, "products/thumbnail");

			if (product.thumbnailImage?.public_id) {
				try {
					await deleteImage(product.thumbnailImage.public_id);
				} catch (e) {
					console.warn("Failed to delete old thumbnail:", e.message);
				}
			}

			product.thumbnailImage = {
				url: uploadRes.secure_url,
				public_id: uploadRes.public_id,
				type: "image",
			};
		}

		let updatedGallery = [...(product.gallery || [])];

		if (req.body.removeImages) {
			const removeList = Array.isArray(req.body.removeImages)
				? req.body.removeImages
				: [req.body.removeImages];

			updatedGallery = updatedGallery.filter((item) => {
				if (removeList.includes(item.public_id)) {
				
					try {
						if (item.type === "video") {
							deleteVideo(item.public_id);
						} else {
							deleteImage(item.public_id);
						}
					} catch (e) {
						console.warn(`Failed to delete ${item.public_id}:`, e.message);
					}
					return false;
				}
				return true; 
			});
		}

		if (req.files?.gallery?.length) {
			const uploadedGallery = await processUploadedGallery(req.files.gallery);
			updatedGallery.push(...uploadedGallery);
		}

		product.gallery = updatedGallery;

		for (const [key, val] of Object.entries(req.body)) {
			if (typeof val === "string" && (val.startsWith("{") || val.startsWith("["))) {
				try {
					req.body[key] = JSON.parse(val);
				} catch (e) {
					console.warn(`Failed to parse field ${key}:`, e.message);
				}
			}
		}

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
			"isActive",
		];

		// ✅ Assign only allowed fields
		for (const key of Object.keys(req.body)) {
			if (allowedFields.includes(key)) {
				product[key] = req.body[key];
			}
		}

		// ✅ Type Casting / Normalization
		if (product.priceRange) {
			if (typeof product.priceRange.min === "string") product.priceRange.min = parseFloat(product.priceRange.min);
			if (typeof product.priceRange.max === "string") product.priceRange.max = parseFloat(product.priceRange.max);
			if (!product.priceRange.currency) product.priceRange.currency = "INR";
		}

		if (typeof product.consultationFee === "string") {
			product.consultationFee = parseFloat(product.consultationFee);
		}

		if (typeof product.customizablePackages === "string") {
			product.customizablePackages = product.customizablePackages === "true";
		}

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

		// ✅ Save only if changes
		if (product.isModified()) {
			await product.save();
		}

		const responseProduct = product.toObject();

		res.json({
			success: true,
			message: "Product updated successfully",
			data: processMedia(responseProduct),
		});

	} catch (error) {
		console.error("❌ Admin update product error:", error);

		if (error.name === "ValidationError") {
			const errors = Object.values(error.errors).map(err => `${err.path}: ${err.message}`);
			return res.status(400).json({
				success: false,
				message: "Validation failed",
				errors,
			});
		}

		res.status(500).json({
			success: false,
			message: "Failed to update product",
			error: error.message,
		});
	}
};


const adminDeleteProduct = async (req, res) => {
	try {
		const product = await Product.findById(req.params.productId);
		if (!product) {
			return res.status(404).json({
				success: false,
				message: 'Product not found',
			});
		}

		// Delete images from Cloudinary
		if (product.images && product.images.length > 0) {
			try {
				const { deleteImage } = require('../config/cloudinary');
				await Promise.all(product.images.map((img) => deleteImage(img)));
			} catch (deleteError) {
				console.error('Failed to delete images:', deleteError);
			}
		}

		await Product.findByIdAndDelete(req.params.productId);

		res.json({
			success: true,
			message: 'Product deleted successfully',
		});
	} catch (error) {
		console.error('Admin delete product error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to delete product',
			error: error.message,
		});
	}
};

const adminUpdateProductStatus = async (req, res) => {
	try {
		const { productId } = req.params;
		const { status } = req.body;

		const validStatuses = ['active', 'inactive', 'pending', 'rejected'];
		if (!validStatuses.includes(status)) {
			return res.status(400).json({
				success: false,
				message: 'Invalid status value',
			});
		}

		const product = await Product.findByIdAndUpdate(
			productId,
			{ status },
			{ new: true }
		).populate('vendorId', 'name email');

		if (!product) {
			return res.status(404).json({
				success: false,
				message: 'Product not found',
			});
		}

		res.json({
			success: true,
			message: `Product status updated to ${status}`,
			data: product,
		});
	} catch (error) {
		console.error('Admin update product status error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to update product status',
			error: error.message,
		});
	}
};

const adminGetProductStats = async (req, res) => {
	try {
		const totalProducts = await Product.countDocuments();
		const activeProducts = await Product.countDocuments({ status: 'active' });
		const pendingProducts = await Product.countDocuments({ status: 'pending' });
		const inactiveProducts = await Product.countDocuments({
			status: 'inactive',
		});

		// Category breakdown
		const categoryStats = await Product.aggregate([
			{ $match: { status: 'active' } },
			{ $group: { _id: '$category', count: { $sum: 1 } } },
			{ $sort: { count: -1 } },
			{ $limit: 10 },
		]);

		// Vendor breakdown
		const vendorStats = await Product.aggregate([
			{ $match: { status: 'active' } },
			{ $group: { _id: '$vendorId', count: { $sum: 1 } } },
			{ $sort: { count: -1 } },
			{ $limit: 10 },
			{
				$lookup: {
					from: 'vendors',
					localField: '_id',
					foreignField: '_id',
					as: 'vendor',
				},
			},
			{ $unwind: '$vendor' },
			{
				$project: {
					vendorName: '$vendor.name',
					count: 1,
				},
			},
		]);

		res.json({
			success: true,
			data: {
				totalProducts,
				activeProducts,
				pendingProducts,
				inactiveProducts,
				categoryStats,
				vendorStats,
			},
		});
	} catch (error) {
		console.error('Admin get product stats error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch product statistics',
			error: error.message,
		});
	}
};

// Add these functions to your existing adminController.js

const updateVendor = async (req, res) => {
	try {
		const { vendorId } = req.params;
		const updateData = req.body;

		// Validate vendor exists
		const vendor = await Vendor.findById(vendorId);
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Update vendor data
		const updatedVendor = await Vendor.findByIdAndUpdate(
			vendorId,
			{
				$set: updateData,
			},
			{
				new: true,
				runValidators: true,
			}
		);

		res.json({
			success: true,
			message: 'Vendor updated successfully',
			data: updatedVendor,
		});
	} catch (error) {
		console.error('Update vendor error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to update vendor',
			error: error.message,
		});
	}
};

const deleteVendor = async (req, res) => {
	try {
		const { vendorId } = req.params;

		// Check if vendor exists
		const vendor = await Vendor.findById(vendorId);
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Optional: Check if vendor has products before deletion
		const productCount = await Product.countDocuments({ vendorId });
		if (productCount > 0) {
			return res.status(400).json({
				success: false,
				message: `Cannot delete vendor. They have ${productCount} products. Please remove products first.`,
			});
		}

		// Delete vendor
		await Vendor.findByIdAndDelete(vendorId);

		res.json({
			success: true,
			message: 'Vendor deleted successfully',
		});
	} catch (error) {
		console.error('Delete vendor error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to delete vendor',
			error: error.message,
		});
	}
};

const adminCreateVendor = async (req, res) => {
	try {
		console.log('📝 Received vendor data:', req.body);
		console.log('📸 Received files:', req.files);

		const vendorData = req.body;

		// Validate required fields including password
		if (!vendorData.name || !vendorData.email || !vendorData.password) {
			return res.status(400).json({
				success: false,
				message: 'Name, email, and password are required',
			});
		}

		// Validate password strength
		if (vendorData.password.length < 6) {
			return res.status(400).json({
				success: false,
				message: 'Password must be at least 6 characters long',
			});
		}

		// Check if vendor with email already exists
		const existingVendor = await Vendor.findOne({ email: vendorData.email });
		if (existingVendor) {
			return res.status(400).json({
				success: false,
				message: 'Vendor with this email already exists',
			});
		}

		// ✅ Create Firebase user account
		let firebaseUser;
		try {
			console.log('🔥 Creating Firebase user for:', vendorData.email);

			firebaseUser = await admin.auth().createUser({
				email: vendorData.email,
				password: vendorData.password,
				displayName: vendorData.name,
				emailVerified: true,
			});

			console.log('✅ Firebase user created with UID:', firebaseUser.uid);

			// Set custom claims for vendor role
			await admin.auth().setCustomUserClaims(firebaseUser.uid, {
				role: 'vendor',
				isAdminCreated: true,
				createdBy: 'admin',
			});

			console.log('✅ Custom claims set for vendor role');
		} catch (firebaseError) {
			console.error('❌ Firebase user creation error:', firebaseError);
			return res.status(400).json({
				success: false,
				message: `Failed to create Firebase user: ${firebaseError.message}`,
				details: firebaseError.code || 'FIREBASE_ERROR',
			});
		}

		// Use real Firebase UID
		const firebaseUid = firebaseUser.uid;

		// ✅ FIXED: Process uploaded images and save FULL Cloudinary URLs
		const images = {
			profileImage: '',
			coverImage: '',
			portfolio: [],
		};

		if (req.files) {
			console.log('📤 Processing image uploads...');

			// ✅ CRITICAL FIX: Upload profile image and save FULL secure_url to MongoDB
			if (req.files.profileImage && req.files.profileImage[0]) {
				try {
					console.log('📤 Uploading profile image to Cloudinary...');
					const profileResult = await uploadImage(
						req.files.profileImage[0].buffer,
						'vendor-profiles'
					);

					// ✅ ENSURE we're getting the full URL, not just public_id
					const fullProfileUrl = profileResult.secure_url || profileResult.url;
					images.profileImage = fullProfileUrl;

					console.log('✅ Profile image uploaded successfully:');
					console.log('   - Public ID:', profileResult.public_id);
					console.log('   - Full URL:', fullProfileUrl);
					console.log('   - Storing in DB:', images.profileImage);
				} catch (error) {
					console.error('❌ Profile image upload error:', error);
					images.profileImage = '';
				}
			}

			// ✅ CRITICAL FIX: Upload cover image and save FULL secure_url to MongoDB
			if (req.files.coverImage && req.files.coverImage[0]) {
				try {
					console.log('📤 Uploading cover image to Cloudinary...');
					const coverResult = await uploadImage(
						req.files.coverImage[0].buffer,
						'vendor-covers'
					);

					// ✅ ENSURE we're getting the full URL, not just public_id
					const fullCoverUrl = coverResult.secure_url || coverResult.url;
					images.coverImage = fullCoverUrl;

					console.log('✅ Cover image uploaded successfully:');
					console.log('   - Public ID:', coverResult.public_id);
					console.log('   - Full URL:', fullCoverUrl);
					console.log('   - Storing in DB:', images.coverImage);
				} catch (error) {
					console.error('❌ Cover image upload error:', error);
					images.coverImage = '';
				}
			}
		}

		// ✅ ADDITIONAL VALIDATION: Ensure URLs are full URLs, not just public_ids
		if (images.profileImage && !images.profileImage.startsWith('http')) {
			console.warn(
				'⚠️ Profile image appears to be public_id, converting to full URL'
			);
			images.profileImage = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/${images.profileImage}`;
		}

		if (images.coverImage && !images.coverImage.startsWith('http')) {
			console.warn(
				'⚠️ Cover image appears to be public_id, converting to full URL'
			);
			images.coverImage = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/${images.coverImage}`;
		}

		console.log('🖼️ Final images object with FULL URLs:', images);

		// Process location data
		const location = {
			city: vendorData.city || '',
			pincode: vendorData.pincode || '',
		};

		// Process categories array from FormData
		const categories = [];
		if (vendorData.categories) {
			if (Array.isArray(vendorData.categories)) {
				categories.push(...vendorData.categories);
			} else {
				let index = 0;
				while (vendorData[`categories[${index}]`]) {
					categories.push(vendorData[`categories[${index}]`]);
					index++;
				}
			}
		}

		console.log('🔍 Processed categories:', categories);

		// Validate categories exist
		if (categories.length > 0) {
			const existingCategories = await Category.find({
				title: { $in: categories },
				isActive: true,
			});

			const validCategories = existingCategories.map((cat) => cat.title);
			const invalidCategories = categories.filter(
				(cat) => !validCategories.includes(cat)
			);

			if (invalidCategories.length > 0) {
				console.log('❌ Invalid categories:', invalidCategories);

				// Cleanup Firebase user if category validation fails
				try {
					await admin.auth().deleteUser(firebaseUser.uid);
					console.log(
						'🧹 Cleaned up Firebase user after category validation failure'
					);
				} catch (cleanupError) {
					console.error('❌ Failed to cleanup Firebase user:', cleanupError);
				}

				return res.status(400).json({
					success: false,
					message: `Invalid categories: ${invalidCategories.join(', ')}`,
					availableCategories: validCategories,
				});
			}
		}

		// Process other arrays with FormData handling
		const processArray = (fieldName) => {
			const result = [];
			if (vendorData[fieldName]) {
				if (Array.isArray(vendorData[fieldName])) {
					result.push(...vendorData[fieldName]);
				} else {
					let index = 0;
					while (vendorData[`${fieldName}[${index}]`]) {
						result.push(vendorData[`${fieldName}[${index}]`]);
						index++;
					}
				}
			}
			return result;
		};

		const languages = processArray('languages');
		const credentials = processArray('credentials');
		const projectTypes = processArray('projectTypes');
		const styles = processArray('styles');
		const businessHighlights = processArray('businessHighlights');

		// ✅ Create vendor in MongoDB with FULL Cloudinary URLs
		console.log(
			'💾 Creating vendor in MongoDB with Firebase UID:',
			firebaseUid
		);
		console.log('🖼️ Saving FULL image URLs to MongoDB:', {
			profileImage: images.profileImage,
			coverImage: images.coverImage,
		});

		const newVendor = new Vendor({
			firebaseUid: firebaseUid,
			title: vendorData.title || 'Professional',
			name: vendorData.name,
			email: vendorData.email,
			phone: vendorData.phone || '',
			professionType: vendorData.professionType || 'Interior Designer',
			license: vendorData.license || 'N/A',
			about: vendorData.about || 'Professional service provider',
			location: location,
			credentials:
				credentials.length > 0 ? credentials : ['Professional Certification'],
			categories: categories,
			projectTypes: projectTypes.length > 0 ? projectTypes : ['Residential'],
			styles: styles.length > 0 ? styles : ['Modern'],
			businessHighlights:
				businessHighlights.length > 0
					? businessHighlights
					: ['Quality Service'],
			languages: languages.length > 0 ? languages : ['English'],
			budgetLevel: vendorData.budgetLevel || 'Medium',
			images: images, // ✅ FULL Cloudinary URLs saved to MongoDB
			role: 'vendor',
			status: 'active',
			isVerified: true,
			rating: 0,
			reviewCount: 0,
			reviews: [],
			products: [],
			fcmToken: null,
			isOnline: false,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		const savedVendor = await newVendor.save();
		console.log('✅ Vendor created successfully in MongoDB:', savedVendor._id);
		console.log('🔗 Firebase UID linked to vendor:', firebaseUid);
		console.log('🖼️ FULL URLs saved to vendor document:', savedVendor.images);

		res.status(201).json({
			success: true,
			message:
				'Vendor created successfully with Firebase authentication and FULL image URLs',
			data: {
				vendor: {
					...savedVendor.toObject(),
					firebaseUid: undefined, // Don't return Firebase UID for security
				},
				authentication: {
					email: vendorData.email,
					firebaseUserCreated: true,
					canLogin: true,
					role: 'vendor',
					message: 'Vendor can now log in with their email and password',
				},
				images: {
					profileUploaded: !!images.profileImage,
					coverUploaded: !!images.coverImage,
					profileUrl: images.profileImage,
					coverUrl: images.coverImage,
					savedToDatabase: true,
					urlsAreFullCloudinaryUrls: true,
				},
			},
		});
	} catch (error) {
		console.error('❌ Admin create vendor error:', error);

		// Cleanup Firebase user if vendor creation fails
		if (firebaseUser?.uid) {
			try {
				await admin.auth().deleteUser(firebaseUser.uid);
				console.log(
					'🧹 Cleaned up Firebase user after vendor creation failure'
				);
			} catch (cleanupError) {
				console.error('❌ Failed to cleanup Firebase user:', cleanupError);
			}
		}

		res.status(500).json({
			success: false,
			message: 'Failed to create vendor',
			error: error.message,
		});
	}
};

const getAllTags = async (req, res) => {
	try {
		// Get usage statistics for each tag
		const tagStats = await Product.aggregate([
			{
				$unwind: '$tags',
			},
			{
				$group: {
					_id: '$tags',
					productCount: { $sum: 1 },
					vendors: { $addToSet: '$vendorId' },
				},
			},
			{
				$addFields: {
					vendorCount: { $size: '$vendors' },
				},
			},
			{
				$sort: { productCount: -1 },
			},
		]);

		// Combine with all available tags
		const tagsWithStats = INTERIOR_TAGS.map((tag) => {
			const stat = tagStats.find((s) => s._id === tag);
			return {
				name: tag,
				productCount: stat?.productCount || 0,
				vendorCount: stat?.vendorCount || 0,
			};
		});

		res.json({
			success: true,
			data: {
				tags: tagsWithStats,
				totalTags: INTERIOR_TAGS.length,
				summary: {
					totalProducts: tagStats.reduce(
						(sum, tag) => sum + tag.productCount,
						0
					),
					totalVendors: [...new Set(tagStats.flatMap((tag) => tag.vendors))]
						.length,
				},
			},
		});
	} catch (error) {
		console.error('Get all tags error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch tags',
			error: error.message,
		});
	}
};

// Add new interior design tag (requires code update)
const addTag = async (req, res) => {
	try {
		const { tagName } = req.body;

		if (!tagName || tagName.trim() === '') {
			return res.status(400).json({
				success: false,
				message: 'Tag name is required',
			});
		}

		const normalizedTagName = tagName.trim();

		if (INTERIOR_TAGS.includes(normalizedTagName)) {
			return res.status(400).json({
				success: false,
				message: 'Tag already exists',
			});
		}

		// Note: This requires updating the model file and restarting server
		res.json({
			success: false,
			message:
				'Adding new tags requires code update and server restart. Please contact development team.',
			data: {
				requestedTag: normalizedTagName,
				currentTags: INTERIOR_TAGS,
				instruction:
					'Add this tag to INTERIOR_TAGS array in Product model and restart server',
			},
		});
	} catch (error) {
		console.error('Add tag error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to add tag',
			error: error.message,
		});
	}
};

// Get tag statistics and usage
const getTagStats = async (req, res) => {
	try {
		const { tagName } = req.params;

		if (!INTERIOR_TAGS.includes(tagName)) {
			return res.status(404).json({
				success: false,
				message: 'Tag not found',
			});
		}

		// Get detailed statistics for specific tag
		const [productStats, vendorStats] = await Promise.all([
			Product.find({ tags: tagName, status: 'active' })
				.populate('vendorId', 'name email')
				.select('name category vendorId createdAt'),
			Product.aggregate([
				{ $match: { tags: tagName } },
				{
					$group: {
						_id: '$vendorId',
						productCount: { $sum: 1 },
						categories: { $addToSet: '$category' },
					},
				},
				{
					$lookup: {
						from: 'vendors',
						localField: '_id',
						foreignField: '_id',
						as: 'vendor',
					},
				},
				{
					$unwind: '$vendor',
				},
				{
					$project: {
						vendorId: '$_id',
						vendorName: '$vendor.name',
						vendorEmail: '$vendor.email',
						productCount: 1,
						categories: 1,
					},
				},
			]),
		]);

		res.json({
			success: true,
			data: {
				tagName,
				statistics: {
					totalProducts: productStats.length,
					totalVendors: vendorStats.length,
					categories: [...new Set(productStats.map((p) => p.category))],
				},
				products: productStats,
				vendorBreakdown: vendorStats,
			},
		});
	} catch (error) {
		console.error('Get tag stats error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch tag statistics',
			error: error.message,
		});
	}
};

// Bulk tag operations
const bulkTagOperations = async (req, res) => {
	try {
		const { operation, fromTag, toTag, productIds } = req.body;

		switch (operation) {
			case 'replace':
				if (!fromTag || !toTag) {
					return res.status(400).json({
						success: false,
						message:
							'Both fromTag and toTag are required for replace operation',
					});
				}

				if (
					!INTERIOR_TAGS.includes(fromTag) ||
					!INTERIOR_TAGS.includes(toTag)
				) {
					return res.status(400).json({
						success: false,
						message: 'Both tags must be valid interior design tags',
					});
				}

				const replaceResult = await Product.updateMany(
					{ tags: fromTag },
					{
						$set: {
							'tags.$': toTag,
						},
					}
				);

				res.json({
					success: true,
					message: `Replaced "${fromTag}" with "${toTag}" in ${replaceResult.modifiedCount} products`,
					data: {
						modifiedCount: replaceResult.modifiedCount,
						operation: 'replace',
					},
				});
				break;

			case 'remove':
				if (!fromTag) {
					return res.status(400).json({
						success: false,
						message: 'fromTag is required for remove operation',
					});
				}

				const removeResult = await Product.updateMany(
					{ tags: fromTag },
					{
						$pull: {
							tags: fromTag,
						},
					}
				);

				res.json({
					success: true,
					message: `Removed "${fromTag}" from ${removeResult.modifiedCount} products`,
					data: {
						modifiedCount: removeResult.modifiedCount,
						operation: 'remove',
					},
				});
				break;

			default:
				res.status(400).json({
					success: false,
					message: 'Invalid operation. Supported operations: replace, remove',
				});
		}
	} catch (error) {
		console.error('Bulk tag operations error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to perform bulk tag operation',
			error: error.message,
		});
	}
};
const generateSlug = (title) => {
	return title
		.toLowerCase()
		.trim()
		.replace(/[^\w\s-]/g, '')
		.replace(/[\s_-]+/g, '-')
		.replace(/^-+|-+$/g, '');
};

const adminCreateCategory = async (req, res) => {
	try {
		console.log('📝 Creating admin platform category:', req.body);
		console.log('📸 Received file:', req.file);

		const { title, description, type, isActive } = req.body;

		// Validate required fields
		if (!title || !description) {
			return res.status(400).json({
				success: false,
				message: 'Title and description are required',
			});
		}
		const slug = generateSlug(title.trim());
		console.log('🔗 Generated slug:', slug);
		// Check if category already exists
		const existingCategory = await Category.findOne({
			$or: [
				{ title: title.trim(), categoryType: 'platform' },
				{ slug: slug, categoryType: 'platform' },
			],
		});

		if (existingCategory) {
			return res.status(400).json({
				success: false,
				message: 'A platform category with this title already exists',
			});
		}

		// Handle image upload
		let imageUrl = null;
		if (req.file) {
			try {
				const result = await uploadImage(req.file.path, 'categories');
				imageUrl = result.public_id;
				console.log('✅ Category image uploaded:', imageUrl);
			} catch (uploadError) {
				console.error('❌ Image upload error:', uploadError);
				return res.status(500).json({
					success: false,
					message: 'Failed to upload category image',
					error: uploadError.stack
				});
			}
		}

		// Create new platform category
		const newCategory = new Category({
			title: title.trim(),
			slug: slug,
			description: description.trim(),

			type: type || 'room',
			isActive:
				isActive !== undefined
					? isActive === 'true' || isActive === true
					: true,
			categoryType: 'platform', // Force platform type for admin
			imageUrl,
			createdAt: new Date(),
		});

		const savedCategory = await newCategory.save();
		console.log(
			'✅ Platform category created successfully:',
			savedCategory.title
		);

		// Process image URL for response
		const categoryObj = savedCategory.toObject();
		if (categoryObj.imageUrl) {
			categoryObj.processedImageUrl = getImageUrl(categoryObj.imageUrl, {
				width: 400,
				height: 300,
				crop: 'fill',
				quality: 'auto',
				fetch_format: 'auto',
			});
		}

		res.status(201).json({
			success: true,
			message: 'Platform category created successfully',
			data: categoryObj,
		});
	} catch (error) {
		console.log('❌ Admin create category error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to create platform category',
			error: error.message,
			error: error.stack
		});
	}
};

const adminDeleteCategory = async (req, res) => {
	try {
		const { categoryId } = req.params;

		const category = await Category.findById(categoryId);
		if (!category) {
			return res.status(404).json({
				success: false,
				message: 'Category not found',
			});
		}

		// Only allow deletion of platform categories by admin
		if (category.categoryType !== 'platform') {
			return res.status(403).json({
				success: false,
				message: 'Only platform categories can be deleted by admin',
			});
		}

		// Delete image from Cloudinary if exists
		if (category.imageUrl) {
			try {
				const { deleteImage } = require('../config/cloudinary');
				await deleteImage(category.imageUrl);
				console.log('✅ Image deleted from Cloudinary');
			} catch (deleteError) {
				console.error('⚠️ Failed to delete image:', deleteError);
			}
		}

		await Category.findByIdAndDelete(categoryId);
		console.log('✅ Platform category deleted successfully');

		res.json({
			success: true,
			message: 'Platform category deleted successfully',
		});
	} catch (error) {
		console.error('❌ Admin delete category error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to delete platform category',
			error: error.message,
		});
	}
};

module.exports = {
	// Dashboard stats
	getDashboardStats,
	getAdminStats,

	// Vendor management
	getAllVendors,
	getPendingVendors,
	updateVendorStatus,
	createVendor,
	getVendorById,

	// Vendor category management
	getVendorCategories,
	updateVendorCategories,

	// User management
	manageUsers,
	getAllUsers,
	getUserById,
	updateUserStatus,
	updateCategory,
	adminGetCategoriesWithVendor,

	adminGetAllProducts,
	adminGetProductById,
	adminCreateProduct,
	adminUpdateProduct,
	adminDeleteProduct,
	adminUpdateProductStatus,
	adminGetProductStats,

	updateVendor,
	deleteVendor,
	adminCreateVendor,
	updateVendorStatus,

	getAllTags,
	addTag,
	getTagStats,
	bulkTagOperations,

	adminCreateCategory,
	adminDeleteCategory,
};
