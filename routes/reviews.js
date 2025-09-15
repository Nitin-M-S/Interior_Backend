const express = require('express');
const {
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
} = require('../controllers/reviewController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateReview } = require('../middleware/validation');
const upload = require('../middleware/upload');

const router = express.Router();

router.get(
	'/vendor/stats',
	authenticate,
	authorize('vendor'),
	getMyReviewStats
);
router.get(
	'/vendor/my-reviews',
	authenticate,
	authorize('vendor'),
	getMyReviews
);

// ✅ PARAMETERIZED ROUTES LAST
router.get('/vendor/:vendorId', getVendorReviews);
router.get('/product/:productId', getProductReviews);

// Vendor response route
router.post('/:id/respond', authenticate, authorize('vendor'), respondToReview);

// User routes
router.post(
	'/',
	authenticate,
	authorize('user', 'vendor'),
	upload.array('images', 5),
	validateReview,
	createReview
);
router.get('/my-reviews', authenticate, authorize('user'), getUserReviews);
router.put(
	'/:id',
	authenticate,
	authorize('user'),
	upload.array('images', 5),
	updateReview
);
router.delete('/:id', authenticate, authorize('user'), deleteReview);

// Admin routes
router.get(
	'/admin/pending',
	authenticate,
	authorize('admin', 'superadmin'),
	getPendingReviews
);
router.patch(
	'/admin/:id/approve',
	authenticate,
	authorize('admin', 'superadmin'),
	approveReview
);
router.patch(
	'/admin/:id/reject',
	authenticate,
	authorize('admin', 'superadmin'),
	rejectReview
);

module.exports = router;
