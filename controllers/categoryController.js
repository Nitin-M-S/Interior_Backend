const Category = require('../models/Category');
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const {
	uploadImage,
	deleteImage,
	getImageUrl,
} = require('../config/cloudinary');
const fs = require('fs');

// ===== CLIENT-FACING ENDPOINTS =====

const getAllCategories = async (req, res) => {
	try {
		const { type, isActive = true } = req.query;

		const query = {
			isActive,
			$or: [
				{ categoryType: 'platform' },
				{ categoryType: 'vendor' },
				{ categoryType: { $exists: false } },
				{ categoryType: null },
			],
		};

		if (type) query.type = type;

		const categories = await Category.find(query).sort({
			displayOrder: 1,
			title: 1,
		});

		const categoriesWithCounts = await Promise.all(
			categories.map(async (category) => {
				const designCount = await Product.countDocuments({
					category: category.title,
					status: 'active',
				});

				// ✅ Process image URL from public_id
				const categoryObj = category.toObject();
				if (categoryObj.imageUrl) {
					categoryObj.processedImageUrl = getImageUrl(categoryObj.imageUrl, {
						width: 400,
						height: 300,
						crop: 'fill',
						quality: 'auto',
						fetch_format: 'auto',
					});
				}

				return {
					...categoryObj,
					designs: designCount,
				};
			})
		);

		res.json({
			success: true,
			data: categoriesWithCounts,
		});
	} catch (error) {
		console.error('Get categories error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch categories',
			error: error.message,
		});
	}
};

const getCategoryById = async (req, res) => {
	try {
		const category = await Category.findOne({
			_id: req.params.id,
			categoryType: 'platform',
		});

		if (!category) {
			return res.status(404).json({
				success: false,
				message: 'Category not found',
			});
		}

		const designCount = await Product.countDocuments({
			category: category.title,
			status: 'active',
		});

		// ✅ Process image URL from public_id
		const categoryObj = category.toObject();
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
			data: {
				...categoryObj,
				designs: designCount,
			},
		});
	} catch (error) {
		console.error('Get category error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch category',
			error: error.message,
		});
	}
};

const getCategoryStats = async (req, res) => {
	try {
		const platformCategories = await Category.find({
			$or: [
				{ categoryType: 'platform' },
				{ categoryType: { $exists: false } },
				{ categoryType: null },
			],
			isActive: true,
		}).sort({ displayOrder: 1, title: 1 });

		const platformCategoryTitles = platformCategories.map((cat) => cat.title);

		const stats = await Product.aggregate([
			{
				$match: {
					status: 'active',
					category: { $in: platformCategoryTitles },
				},
			},
			{
				$group: {
					_id: '$category',
					count: { $sum: 1 },
					avgRating: { $avg: '$rating' },
				},
			},
			{ $sort: { count: -1 } },
		]);

		res.json({
			success: true,
			data: stats,
		});
	} catch (error) {
		console.error('Get category stats error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch category statistics',
			error: error.message,
		});
	}
};

// ===== ADMIN/PLATFORM MANAGEMENT ENDPOINTS =====

const createCategory = async (req, res) => {
	try {
		const { title, description, type, displayOrder, metadata } = req.body;

		const existingCategory = await Category.findOne({
			title,
			categoryType: 'platform',
		});

		if (existingCategory) {
			return res.status(400).json({
				success: false,
				message: 'Platform category with this title already exists',
			});
		}

		let imagePublicId = '';
		if (req.file) {
			try {
				// ✅ Upload to Cloudinary and store public_id
				const result = await uploadImage(req.file.path, 'categories');
				imagePublicId = result.public_id;
			} catch (uploadError) {
				console.error('Cloudinary upload error:', uploadError);
				return res.status(500).json({
					success: false,
					message: 'Failed to upload image',
				});
			}
		} else {
			return res.status(400).json({
				success: false,
				message: 'Category image is required',
			});
		}

		const category = new Category({
			title,
			description,
			imageUrl: imagePublicId, // ✅ Store public_id, not secure_url
			type,
			displayOrder: displayOrder || 0,
			metadata,
			categoryType: 'platform',
			isGlobal: true,
		});

		await category.save();

		// ✅ Process image URL before sending response
		const categoryObj = category.toObject();
		categoryObj.processedImageUrl = getImageUrl(imagePublicId, {
			width: 400,
			height: 300,
			crop: 'fill',
			quality: 'auto',
			fetch_format: 'auto',
		});

		res.status(201).json({
			success: true,
			message: 'Platform category created successfully',
			data: categoryObj,
		});
	} catch (error) {
		console.error('Create category error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to create category',
			error: error.message,
		});
	}
};

const updateCategory = async (req, res) => {
	try {
		const { title, description, type, displayOrder, isActive, metadata } =
			req.body;

		const category = await Category.findOne({
			_id: req.params.id,
			categoryType: 'platform',
		});

		if (!category) {
			return res.status(404).json({
				success: false,
				message: 'Platform category not found',
			});
		}

		let imagePublicId = category.imageUrl;
		if (req.file) {
			try {
				// ✅ Delete old image using public_id
				if (category.imageUrl) {
					await deleteImage(category.imageUrl);

				}

				// ✅ Upload new image and store public_id
				const result = await uploadImage(req.file.path, 'categories');
				imagePublicId = result.public_id;

				console.log("🔎 req.body:", req.body);
				console.log("🔎 req.file:", req.file);

			} catch (uploadError) {
				console.error('Cloudinary upload error:', uploadError);
				return res.status(500).json({
					success: false,
					message: 'Failed to upload image',
				});
			}
		}

		const updatedCategory = await Category.findByIdAndUpdate(
			req.params.id,
			{
				title,
				description,
				imageUrl: imagePublicId, // ✅ Store public_id
				type,
				displayOrder,
				isActive,
				metadata,
			},
			{ new: true, runValidators: true }
		);

		// ✅ Process image URL before sending response
		const categoryObj = updatedCategory.toObject();
		categoryObj.processedImageUrl = getImageUrl(imagePublicId, {
			width: 400,
			height: 300,
			crop: 'fill',
			quality: 'auto',
			fetch_format: 'auto',
		});

		res.json({
			success: true,
			message: 'Platform category updated successfully',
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

const deleteCategory = async (req, res) => {
	try {
		const category = await Category.findOne({
			_id: req.params.id,
			categoryType: 'platform',
		});

		if (!category) {
			return res.status(404).json({
				success: false,
				message: 'Platform category not found',
			});
		}

		const productCount = await Product.countDocuments({
			category: category.title,
		});

		if (productCount > 0) {
			return res.status(400).json({
				success: false,
				message: `Cannot delete category. It is being used by ${productCount} products.`,
			});
		}

		// ✅ Delete image using public_id
		if (category.imageUrl) {
			await deleteImage(category.imageUrl);
		}

		await Category.findByIdAndDelete(req.params.id);

		res.json({
			success: true,
			message: 'Platform category deleted successfully',
		});
	} catch (error) {
		console.error('Delete category error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to delete category',
			error: error.message,
		});
	}
};

// ===== UTILITY ENDPOINTS =====

const getCategoriesForDropdown = async (req, res) => {
	try {
		const { parentOnly = false, format = 'detailed' } = req.query;

		let query = {
			isActive: true,
			categoryType: 'platform',
		};

		if (parentOnly === 'true') {
			query.type = { $in: ['room', 'service'] };
		}

		const categories = await Category.find(query)
			.select('title description type slug imageUrl displayOrder')
			.sort({ displayOrder: 1, title: 1 });

		let responseData;
		if (format === 'simple') {
			responseData = categories.map((cat) => ({
				value: cat.title,
				label: cat.title,
				description: cat.description,
			}));
		} else {
			responseData = await Promise.all(
				categories.map(async (category) => {
					const productCount = await Product.countDocuments({
						category: category.title,
						status: 'active',
					});

					// ✅ Process image URL from public_id
					const categoryObj = category.toObject();
					if (categoryObj.imageUrl) {
						categoryObj.processedImageUrl = getImageUrl(categoryObj.imageUrl, {
							width: 400,
							height: 300,
							crop: 'fill',
							quality: 'auto',
							fetch_format: 'auto',
						});
					}

					return {
						...categoryObj,
						productCount,
						hasProducts: productCount > 0,
					};
				})
			);
			responseData.sort((a, b) => b.productCount - a.productCount);
		}

		res.json({
			success: true,
			data: responseData,
			count: responseData.length,
		});
	} catch (error) {
		console.error('Get categories for dropdown error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch categories',
			error: error.message,
		});
	}
};

// ===== VENDOR-SPECIFIC ENDPOINTS =====

const getVendorAvailableCategories = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const platformCategories = await Category.find({
			categoryType: 'platform',
			isActive: true,
		}).sort({ displayOrder: 1, title: 1 });

		const vendorCategories = await Category.find({
			vendorId: vendor._id,
			categoryType: 'vendor',
			isActive: true,
		}).sort({ title: 1 });

		// ✅ Process images for platform categories
		const processedPlatformCategories = platformCategories.map((cat) => {
			const categoryObj = cat.toObject();
			if (categoryObj.imageUrl) {
				categoryObj.processedImageUrl = getImageUrl(categoryObj.imageUrl, {
					width: 400,
					height: 300,
					crop: 'fill',
					quality: 'auto',
					fetch_format: 'auto',
				});
			}
			return {
				...categoryObj,
				isOwned: false,
				canEdit: false,
				source: 'platform',
			};
		});

		// ✅ Process images for vendor categories
		const processedVendorCategories = vendorCategories.map((cat) => {
			const categoryObj = cat.toObject();
			if (categoryObj.imageUrl) {
				categoryObj.processedImageUrl = getImageUrl(categoryObj.imageUrl, {
					width: 400,
					height: 300,
					crop: 'fill',
					quality: 'auto',
					fetch_format: 'auto',
				});
			}
			return {
				...categoryObj,
				isOwned: true,
				canEdit: true,
				source: 'vendor',
			};
		});

		const allCategories = [
			...processedPlatformCategories,
			...processedVendorCategories,
		];

		res.json({
			success: true,
			data: allCategories,
			summary: {
				platform: processedPlatformCategories.length,
				vendor: processedVendorCategories.length,
				total: allCategories.length,
			},
		});
	} catch (error) {
		console.error('Get vendor available categories error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch available categories',
			error: error.message,
		});
	}
};

const createVendorCategory = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const { title, description, type = 'room', isActive = true } = req.body;
		let metadata = {};
		if (req.body.metadata) {
			try {
				metadata = JSON.parse(req.body.metadata);
			} catch (e) {
				console.warn('Invalid metadata JSON:', req.body.metadata);
			}
		}

		const existingVendorCategory = await Category.findOne({
			title,
			vendorId: vendor._id,
			categoryType: 'vendor',
		});

		if (existingVendorCategory) {
			return res.status(400).json({
				success: false,
				message: 'You already have a category with this title',
			});
		}

		const conflictingPlatformCategory = await Category.findOne({
			title,
			categoryType: 'platform',
		});

		if (conflictingPlatformCategory) {
			return res.status(400).json({
				success: false,
				message:
					'This title conflicts with a platform category. Please choose a different name.',
			});
		}

		const generateSlug = (title, vendorId) => {
			const baseSlug = title
				.toLowerCase()
				.replace(/[^a-zA-Z0-9\s]/g, '')
				.replace(/\s+/g, '-');
			return `${baseSlug}-${vendorId}`;
		};

		const slug = generateSlug(title, vendor._id);

		let imagePublicId = '';
		if (req.file) {
			try {
				// ✅ Upload to Cloudinary and store public_id
				const result = await uploadImage(req.file.path, 'vendor-categories');
				imagePublicId = result.public_id;
			} catch (uploadError) {
				console.error('Cloudinary upload error:', uploadError);
				return res.status(500).json({
					success: false,
					message: 'Failed to upload image',
				});
			}
		}

		const category = new Category({
			title,
			description,
			slug,
			imageUrl: imagePublicId, // ✅ Store public_id
			type,
			isActive,
			metadata,
			categoryType: 'vendor',
			vendorId: vendor._id,
			isGlobal: false,
		});

		await category.save();

		// ✅ Process image URL before sending response
		const categoryObj = category.toObject();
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
			message: 'Custom category created successfully',
			data: {
				...categoryObj,
				source: 'vendor',
				isOwned: true,
				canEdit: true,
			},
		});
	} catch (error) {
		console.error('Create vendor category error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to create category',
			error: error.message,
		});
	}
};

const updateVendorCategory = async (req, res) => {
	let tempFilePath = null;
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const category = await Category.findOne({
			_id: req.params.id,
			vendorId: vendor._id,
			categoryType: 'vendor',
		});

		if (!category) {
			return res.status(404).json({
				success: false,
				message: 'Category not found or you do not have permission to edit it',
			});
		}

		const { title, description, type, isActive } = req.body;
		let metadata = category.metadata;
		if (req.body.metadata) {
			try {
				metadata =
					typeof req.body.metadata === 'string'
						? JSON.parse(req.body.metadata)
						: req.body.metadata;
			} catch (e) {
				console.warn('Invalid metadata JSON:', req.body.metadata);
				metadata = category.metadata;
			}
		}

		// Validation checks
		if (title && title !== category.title) {
			const existingVendorCategory = await Category.findOne({
				title,
				vendorId: vendor._id,
				categoryType: 'vendor',
				_id: { $ne: req.params.id },
			});

			if (existingVendorCategory) {
				return res.status(400).json({
					success: false,
					message: 'You already have a category with this title',
				});
			}

			const conflictingPlatformCategory = await Category.findOne({
				title,
				categoryType: 'platform',
			});

			if (conflictingPlatformCategory) {
				return res.status(400).json({
					success: false,
					message:
						'This title conflicts with a platform category. Please choose a different name.',
				});
			}
		}

		const generateSlug = (title, vendorId) => {
			const baseSlug = title
				.toLowerCase()
				.replace(/[^a-zA-Z0-9\s]/g, '')
				.replace(/\s+/g, '-');
			return `${baseSlug}-${vendorId}`;
		};

		let updateFields = {
			title: title || category.title,
			description: description || category.description,
			type: type || category.type,
			isActive: isActive !== undefined ? isActive : category.isActive,
			metadata: metadata,
			updatedAt: new Date(),
		};

		if (title && title !== category.title) {
			updateFields.slug = generateSlug(title, vendor._id);
		}

		let imagePublicId = category.imageUrl;
		if (req.file) {
			tempFilePath = req.file.path;
			try {
				if (!fs.existsSync(tempFilePath)) {
					throw new Error(`Temporary file not found: ${tempFilePath}`);
				}

				// ✅ Delete old image using public_id
				if (category.imageUrl) {
					await deleteImage(category.imageUrl);
				}

				// ✅ Upload new image and store public_id
				const result = await uploadImage(tempFilePath, 'vendor-categories');
				imagePublicId = result.public_id;

				fs.unlinkSync(tempFilePath);
				tempFilePath = null;
			} catch (uploadError) {
				console.error('Cloudinary upload error:', uploadError);
				if (tempFilePath && fs.existsSync(tempFilePath)) {
					fs.unlinkSync(tempFilePath);
				}
				return res.status(500).json({
					success: false,
					message: 'Failed to upload image',
					error: uploadError.message,
				});
			}
		}

		updateFields.imageUrl = imagePublicId;

		const updatedCategory = await Category.findByIdAndUpdate(
			req.params.id,
			updateFields,
			{ new: true, runValidators: true }
		);

		if (!updatedCategory) {
			return res.status(404).json({
				success: false,
				message: 'Failed to update category',
			});
		}

		// ✅ Process image URL before sending response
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
			data: {
				...categoryObj,
				source: 'vendor',
				isOwned: true,
				canEdit: true,
			},
		});
	} catch (error) {
		console.error('Update vendor category error:', error);
		if (tempFilePath && fs.existsSync(tempFilePath)) {
			try {
				fs.unlinkSync(tempFilePath);
			} catch (cleanupError) {
				console.error('Failed to cleanup temp file:', cleanupError);
			}
		}
		res.status(500).json({
			success: false,
			message: 'Failed to update category',
			error: error.message,
		});
	}
};

const deleteVendorCategory = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const category = await Category.findOne({
			_id: req.params.id,
			vendorId: vendor._id,
			categoryType: 'vendor',
		});

		if (!category) {
			return res.status(404).json({
				success: false,
				message:
					'Category not found or you do not have permission to delete it',
			});
		}

		const productCount = await Product.countDocuments({
			category: category.title,
			vendorId: vendor._id,
		});

		if (productCount > 0) {
			return res.status(400).json({
				success: false,
				message: `Cannot delete category. It is being used by ${productCount} of your products. Please reassign or delete those products first.`,
			});
		}

		// ✅ Delete image using public_id
		if (category.imageUrl) {
			await deleteImage(category.imageUrl);
		}

		await Category.findByIdAndDelete(req.params.id);

		res.json({
			success: true,
			message: 'Category deleted successfully',
		});
	} catch (error) {
		console.error('Delete vendor category error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to delete category',
			error: error.message,
		});
	}
};

const getVendorSelectedCategories = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		res.json({
			success: true,
			data: vendor.categories || [],
			message: `Found ${(vendor.categories || []).length
				} selected platform categories`,
		});
	} catch (error) {
		console.error('Get vendor selected categories error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const updateVendorSelectedCategories = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		const { selectedCategories } = req.body;

		if (!Array.isArray(selectedCategories)) {
			return res.status(400).json({
				success: false,
				message: 'selectedCategories must be an array',
			});
		}

		if (selectedCategories.length > 0) {
			const platformCategories = await Category.find({
				title: { $in: selectedCategories },
				categoryType: 'platform',
				isActive: true,
			});

			const validCategoryTitles = platformCategories.map((cat) => cat.title);
			const invalidCategories = selectedCategories.filter(
				(cat) => !validCategoryTitles.includes(cat)
			);

			if (invalidCategories.length > 0) {
				return res.status(400).json({
					success: false,
					message: `Invalid platform categories: ${invalidCategories.join(
						', '
					)}`,
				});
			}
		}

		const updatedVendor = await Vendor.findByIdAndUpdate(
			vendor._id,
			{
				categories: selectedCategories,
				updatedAt: new Date(),
			},
			{ new: true }
		);

		res.json({
			success: true,
			message: `Successfully updated ${selectedCategories.length} selected platform categories`,
			data: {
				selectedCategories: updatedVendor.categories,
				count: selectedCategories.length,
			},
		});
	} catch (error) {
		console.error('Update vendor selected categories error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

module.exports = {
	// Client-facing endpoints
	getAllCategories,
	getCategoryById,
	getCategoryStats,
	// Admin/Platform management
	createCategory,
	updateCategory,
	deleteCategory,
	// Utility endpoint
	getCategoriesForDropdown,
	// Vendor-specific endpoints
	getVendorAvailableCategories,
	createVendorCategory,
	updateVendorCategory,
	deleteVendorCategory,
	getVendorSelectedCategories,
	updateVendorSelectedCategories,
};
