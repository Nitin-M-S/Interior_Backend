const { body, validationResult } = require('express-validator');
const Category = require('../models/Category');
const Vendor = require('../models/Vendor');

// ====================== PRODUCT VALIDATION ======================

const validateProduct = [
	// Basic product fields
	body('name')
		.trim()
		.isLength({ min: 3, max: 100 })
		.withMessage('Product name must be between 3 and 100 characters'),

	body('shortDescription')
		.trim()
		.isLength({ min: 3, max: 500 })
		.withMessage('Short description must be between 3 and 500 characters'),

	// ✅ FIXED: Category validation with proper vendor lookup
	body('category')
		.notEmpty()
		.withMessage('Category is required')
		.custom(async (value, { req }) => {
			try {

				const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
				if (!vendor) {
					throw new Error('Vendor not found');
				}

				const platformCategories = await Category.find({
					categoryType: 'platform',
					isActive: true,
				});

				const vendorCategories = await Category.find({
					vendorId: vendor._id,
					categoryType: 'vendor',
					isActive: true,
				});

				const validCategories = [
					...platformCategories.map((cat) => cat.title), // ALL active platform categories
					...vendorCategories.map((cat) => cat.title),   // Vendor custom categories
				];

				if (!validCategories.includes(value)) {
					throw new Error('Invalid category. Please select a valid category.');
				}

				return true;
			} catch (error) {
				throw new Error('Invalid category. Please select a valid category.');
			}
		}),

	// ✅ FIXED: Vendor field validation - these should be populated by middleware
	body('vendorId')
		.notEmpty()
		.withMessage('Invalid value')
		.isMongoId()
		.withMessage('Valid vendor ID is required'),

	body('vendorName')
		.trim()
		.isLength({ min: 1, max: 100 })
		.withMessage('Vendor name is required'),

	// ✅ FIXED: Handle FormData priceRange fields
	body('priceRange.min')
		.optional()
		.isFloat({ min: 0 })
		.withMessage('Minimum price must be a positive number'),

	body('priceRange.max')
		.optional()
		.isFloat({ min: 0 })
		.withMessage('Maximum price must be a positive number'),

	// Optional fields
	body('fullDescription')
		.optional()
		.trim()
		.isLength({ max: 2000 })
		.withMessage('Full description must be less than 2000 characters'),

	body('consultationFee')
		.optional()
		.isFloat({ min: 0 })
		.withMessage('Consultation fee must be a positive number'),

	body('customizablePackages')
		.optional()
		.isBoolean()
		.withMessage('Customizable packages must be a boolean'),

	body('status')
		.optional()
		.isIn(['active', 'inactive', 'draft'])
		.withMessage('Invalid status'),

	// ✅ FIXED: Custom validation for price range
	body('priceRange.min').custom((value, { req }) => {
		const min = parseFloat(value);
		const max = parseFloat(req.body['priceRange.max']);

		if (min && max && min >= max) {
			throw new Error('Minimum price cannot be greater than maximum price');
		}
		return true;
	}),

	// Array field validations
	body('features')
		.optional()
		.isArray()
		.withMessage('Features must be an array'),

	body('tags').optional().isArray().withMessage('Tags must be an array'),

	body('features.*')
		.optional()
		.trim()
		.isLength({ min: 1, max: 100 })
		.withMessage('Each feature must be between 1 and 100 characters'),

	body('tags.*')
		.optional()
		.trim()
		.isLength({ min: 1, max: 50 })
		.withMessage('Each tag must be between 1 and 50 characters'),
];

// ====================== PRODUCT UPDATE VALIDATION ======================

const validateProductUpdate = [
	body('name')
		.optional()
		.trim()
		.isLength({ min: 3, max: 100 })
		.withMessage('Product name must be between 3 and 100 characters'),

	// ✅ FIXED: Dynamic category validation for updates too
	body('category')
		.notEmpty()
		.withMessage('Category is required')
		.custom(async (value, { req }) => {
			try {

				const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
				if (!vendor) {
					throw new Error('Vendor not found');
				}

				const platformCategories = await Category.find({
					categoryType: 'platform',
					isActive: true,
				});

				const vendorCategories = await Category.find({
					vendorId: vendor._id,
					categoryType: 'vendor',
					isActive: true,
				});

				const validCategories = [
					...platformCategories.map((cat) => cat.title), // ALL active platform categories
					...vendorCategories.map((cat) => cat.title),   // Vendor custom categories
				];

				if (!validCategories.includes(value)) {
					throw new Error('Invalid category. Please select a valid category.');
				}

				return true;
			} catch (error) {
				throw new Error('Invalid category. Please select a valid category.');
			}
		}),

	body('shortDescription')
		.optional()
		.trim()
		.isLength({ min: 3, max: 500 })
		.withMessage('Short description must be between 3 and 500 characters'),

	body('priceRange.min')
		.optional()
		.isFloat({ min: 0 })
		.withMessage('Minimum price must be a positive number'),

	body('priceRange.max')
		.optional()
		.isFloat({ min: 0 })
		.withMessage('Maximum price must be a positive number'),

	body('status')
		.optional()
		.isIn(['active', 'inactive', 'draft'])
		.withMessage('Invalid status'),
];

const validateMessage = [
	body('vendorId').isMongoId().withMessage('Invalid vendor ID'),

	body('name')
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('Name must be between 2 and 50 characters'),

	body('email').isEmail().normalizeEmail().withMessage('Invalid email address'),

	body('phone').isMobilePhone('en-IN').withMessage('Invalid phone number'),

	body('message')
		.trim()
		.isLength({ min: 10, max: 1000 })
		.withMessage('Message must be between 10 and 1000 characters'),

	body('productId').optional().isMongoId().withMessage('Invalid product ID'),

	body('subject')
		.optional()
		.trim()
		.isLength({ min: 3, max: 100 })
		.withMessage('Subject must be between 3 and 100 characters'),
];

// ====================== REVIEW VALIDATION ======================

const validateReview = [
	body('vendorId').isMongoId().withMessage('Invalid vendor ID'),

	body('rating')
		.isInt({ min: 1, max: 5 })
		.withMessage('Rating must be between 1 and 5'),

	body('reviewText')
		.trim()
		.isLength({ min: 10, max: 1000 })
		.withMessage('Review text must be between 10 and 1000 characters'),

	body('productId').optional().isMongoId().withMessage('Invalid product ID'),

	body('title')
		.optional()
		.trim()
		.isLength({ min: 3, max: 100 })
		.withMessage('Review title must be between 3 and 100 characters'),

	body('customerName')
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('Customer name must be between 2 and 50 characters'),

	body('customerEmail')
		.isEmail()
		.normalizeEmail()
		.withMessage('Invalid email address'),
];

// ====================== AUTHENTICATION VALIDATION ======================

const validateRegistration = [
	body('name')
		.trim()
		.escape()
		.isLength({ min: 2, max: 50 })
		.withMessage('Name must be between 2 and 50 characters'),

	body('email').isEmail().normalizeEmail().withMessage('Invalid email address'),

	body('phone')
		.optional()
		.isMobilePhone('en-IN')
		.withMessage('Invalid phone number'),

	body('role')
		.optional()
		.isIn(['user', 'vendor', 'admin'])
		.withMessage('Invalid user role'),

	body('firebaseToken').notEmpty().withMessage('Firebase token is required'),

	body('authProvider')
		.optional()
		.isIn(['email', 'google'])
		.withMessage('Invalid auth provider'),

	// Vendor-specific fields
	body('title')
		.optional()
		.trim()
		.isLength({ min: 2, max: 100 })
		.withMessage('Professional title must be between 2 and 100 characters'),

	body('professionType')
		.optional()
		.isIn([
			'Interior Designer',
			'Architect',
			'Contractor',
			'Consultant',
			'Other',
		])
		.withMessage('Invalid profession type'),

	body('location.city')
		.optional()
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('City must be between 2 and 50 characters'),

	body('location.state')
		.optional()
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('State must be between 2 and 50 characters'),
];

const validateLogin = [
	body('email').isEmail().normalizeEmail().withMessage('Invalid email address'),

	body('firebaseToken').notEmpty().withMessage('Firebase token is required'),
];

// ====================== USER UPDATE VALIDATION ======================

const validateUserUpdate = [
	body('name')
		.optional()
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('Name must be between 2 and 50 characters'),

	body('phone')
		.optional()
		.isMobilePhone('en-IN')
		.withMessage('Invalid phone number'),

	body('location.city')
		.optional()
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('City must be between 2 and 50 characters'),

	body('location.state')
		.optional()
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('State must be between 2 and 50 characters'),

	body('location.pincode')
		.optional()
		.isPostalCode('IN')
		.withMessage('Invalid pincode'),

	body('about')
		.optional()
		.trim()
		.isLength({ max: 500 })
		.withMessage('About section must be less than 500 characters'),
];

// ====================== VENDOR PROFILE VALIDATION ======================

const validateVendorUpdate = [
	body('name')
		.optional()
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('Name must be between 2 and 50 characters'),

	body('title')
		.optional()
		.trim()
		.isLength({ min: 2, max: 100 })
		.withMessage('Professional title must be between 2 and 100 characters'),

	body('email')
		.optional()
		.isEmail()
		.normalizeEmail()
		.withMessage('Invalid email address'),

	body('phone')
		.optional()
		.isMobilePhone('en-IN')
		.withMessage('Invalid phone number'),

	body('professionType')
		.optional()
		.isIn([
			'Interior Designer',
			'Architect',
			'Contractor',
			'Consultant',
			'Other',
		])
		.withMessage('Invalid profession type'),

	body('license')
		.optional()
		.trim()
		.isLength({ max: 100 })
		.withMessage('License must be less than 100 characters'),

	body('about')
		.optional()
		.trim()
		.isLength({ max: 1000 })
		.withMessage('About section must be less than 1000 characters'),

	body('budgetLevel')
		.optional()
		.isIn(['Budget', 'Medium', 'Premium', 'Luxury'])
		.withMessage('Invalid budget level'),

	body('location.city')
		.optional()
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('City must be between 2 and 50 characters'),

	body('location.state')
		.optional()
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('State must be between 2 and 50 characters'),

	body('location.pincode')
		.optional()
		.isPostalCode('IN')
		.withMessage('Invalid pincode'),

	// Array validations
	body('categories')
		.optional()
		.isArray()
		.withMessage('Categories must be an array'),

	body('projectTypes')
		.optional()
		.isArray()
		.withMessage('Project types must be an array'),

	body('styles').optional().isArray().withMessage('Styles must be an array'),

	body('languages')
		.optional()
		.isArray()
		.withMessage('Languages must be an array'),

	body('businessHighlights')
		.optional()
		.isArray()
		.withMessage('Business highlights must be an array'),

	body('credentials')
		.optional()
		.isArray()
		.withMessage('Credentials must be an array'),
];

// ====================== CATEGORY VALIDATION ======================

const validateCategory = [
	body('title')
		.trim()
		.isLength({ min: 2, max: 100 })
		.withMessage('Category title must be between 2 and 100 characters'),

	body('description')
		.trim()
		.isLength({ min: 10, max: 500 })
		.withMessage('Category description must be between 10 and 500 characters'),

	body('type')
		.optional()
		.isIn(['room', 'service', 'style'])
		.withMessage('Invalid category type'),

	body('isActive')
		.optional()
		.isBoolean()
		.withMessage('isActive must be a boolean'),
];

// ====================== SEARCH VALIDATION ======================

const validateSearch = [
	body('search')
		.optional()
		.trim()
		.isLength({ min: 1, max: 100 })
		.withMessage('Search query must be between 1 and 100 characters'),

	body('category')
		.optional()
		.trim()
		.isLength({ min: 1, max: 50 })
		.withMessage('Category filter is invalid'),

	body('priceMin')
		.optional()
		.isFloat({ min: 0 })
		.withMessage('Minimum price must be a positive number'),

	body('priceMax')
		.optional()
		.isFloat({ min: 0 })
		.withMessage('Maximum price must be a positive number'),

	body('location')
		.optional()
		.trim()
		.isLength({ min: 2, max: 50 })
		.withMessage('Location must be between 2 and 50 characters'),

	body('rating')
		.optional()
		.isFloat({ min: 1, max: 5 })
		.withMessage('Rating must be between 1 and 5'),
];

// ====================== ERROR HANDLING ======================

const handleValidationErrors = (req, res, next) => {
	const errors = validationResult(req);

	if (!errors.isEmpty()) {
		const formattedErrors = errors.array().map((error) => ({
			field: error.path || error.param,
			message: error.msg,
			value: error.value,
			location: error.location,
		}));

		return res.status(400).json({
			success: false,
			message: 'Validation failed',
			errors: formattedErrors.map((err) => `${err.field}: ${err.message}`),
			validationDetails: formattedErrors,
			receivedData: req.body,
			timestamp: new Date().toISOString(),
		});
	}

	next();
};

// ====================== EXPORTS ======================

module.exports = {
	// Product validations
	validateProduct,
	validateProductUpdate,

	// Communication validations
	validateMessage,
	validateReview,

	// Authentication validations
	validateRegistration,
	validateLogin,

	// Profile validations
	validateUserUpdate,
	validateVendorUpdate,

	// Category validations
	validateCategory,

	// Search validations
	validateSearch,

	// Error handling
	handleValidationErrors,
};
