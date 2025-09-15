const express = require('express');
const {
	getAllVendors,
	getVendorById,
	updateVendorProfile,
	getVendorDashboard,
	approveVendor,
	rejectVendor,
	getPendingVendors,
	debugVendorProfile,
	getVendorProfile,
	getCategoryBreakdown,
	getVendorPlan,
	getRecentActivities,
	getPerformanceMetrics,
	deletePortfolioImage,
	uploadPortfolioImages,
	getAvailableTags,
	getPopularTags,
	updateVendorImages,
} = require('../controllers/vendorController');
const { authenticate, authorize } = require('../middleware/auth');
const multer = require('multer');
const { validateVendorUpdate } = require('../middleware/validation');

const router = express.Router();
const upload = multer({
	storage: multer.memoryStorage(), // Store in memory for processing
	limits: {
		fileSize: 5 * 1024 * 1024, // 5MB limit
	},
});
// ========== SPECIFIC ROUTES FIRST ==========
// These MUST come before parameterized routes

// Vendor profile routes (authenticated)
router.get('/profile', authenticate, authorize('vendor'), getVendorProfile);
router.put(
	'/profile',
	authenticate,
	authorize('vendor'),
	upload.fields([
		{ name: 'profileImage', maxCount: 1 },
		{ name: 'coverImage', maxCount: 1 },
		{ name: 'portfolio', maxCount: 10 },
	]),
	validateVendorUpdate,
	updateVendorProfile
);

// ✅ FIXED: Dashboard route (was /dashboard/stats, should be /dashboard)
router.get('/dashboard', authenticate, authorize('vendor'), getVendorDashboard);

// Category management routes
router.get(
	'/categories/breakdown',
	authenticate,
	authorize('vendor'),
	getCategoryBreakdown
);

// Vendor analytics and metrics
router.get('/plan', authenticate, authorize('vendor'), getVendorPlan);
router.get(
	'/recent-activities',
	authenticate,
	authorize('vendor'),
	getRecentActivities
);
router.put(
	'/profile/images',
	authenticate,
	upload.fields([
		{ name: 'profileImage', maxCount: 1 },
		{ name: 'coverImage', maxCount: 1 },
	]),
	updateVendorImages
);
router.get(
	'/performance',
	authenticate,
	authorize('vendor'),
	getPerformanceMetrics
);

// Debug and validation routes
router.get(
	'/debug/profile',
	authenticate,
	authorize('vendor'),
	debugVendorProfile
);

// ✅ ADDED: Session validation route (if you have this function)
// router.get('/validate-session', authenticate, authorize('vendor'), validateVendorSession);

// Admin management routes (specific paths with parameters)
router.get(
	'/admin/pending',
	authenticate,
	authorize('admin', 'superadmin'),
	getPendingVendors
);
router.patch(
	'/admin/:id/approve',
	authenticate,
	authorize('admin', 'superadmin'),
	approveVendor
);
router.patch(
	'/admin/:id/reject',
	authenticate,
	authorize('admin', 'superadmin'),
	rejectVendor
);
router.post(
	'/profile/portfolio',
	authenticate,
	upload.fields([{ name: 'portfolio', maxCount: 10 }]),
	uploadPortfolioImages
);
router.get('/tags', authenticate, authorize('vendor'), getAvailableTags);
router.get('/tags/popular', authenticate, authorize('vendor'), getPopularTags);
router.delete('/profile/portfolio', authenticate, deletePortfolioImage);

// ========== PARAMETERIZED ROUTES LAST ==========
// These must come AFTER all specific routes

// Public routes
router.get('/', getAllVendors);

router.get('/:id', getVendorById);

module.exports = router;
