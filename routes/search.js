const express = require('express');
const {
	globalSearch,
	searchSuggestions,
	advancedSearch,
	searchByLocation,
	getSearchAnalytics,
} = require('../controllers/searchController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/', globalSearch);
router.get('/suggestions', searchSuggestions);
router.get('/advanced', advancedSearch);
router.get('/location', searchByLocation);

// Admin routes
router.get(
	'/analytics',
	authenticate,
	authorize('admin', 'superadmin'),
	getSearchAnalytics
);

module.exports = router;
