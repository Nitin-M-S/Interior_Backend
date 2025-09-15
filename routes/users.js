const express = require('express');
const {
	getUserProfile,
	updateUserProfile,
	addToFavorites,
	removeFromFavorites,
	getFavorites,
	getUserDashboard,
	deleteUserAccount,
} = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateUserUpdate } = require('../middleware/validation');
const multer = require('multer'); // ✅ Add multer

const router = express.Router();

// ✅ Configure multer for file uploads (same as vendor routes)
const upload = multer({
	storage: multer.memoryStorage(), // Store in memory for Cloudinary processing
	limits: {
		fileSize: 5 * 1024 * 1024, // 5MB limit
	},
	fileFilter: (req, file, cb) => {
		// Only allow image files
		if (file.mimetype.startsWith('image/')) {
			cb(null, true);
		} else {
			cb(new Error('Only image files are allowed!'), false);
		}
	},
});

// All routes require authentication
router.use(authenticate);
router.use(authorize('user'));

// Profile routes
router.get('/profile', getUserProfile);
router.put(
	'/profile',
	upload.fields([
		{ name: 'profileImage', maxCount: 1 }, // ✅ Updated to use multer fields
	]),
	validateUserUpdate,
	updateUserProfile
);
router.delete('/profile', deleteUserAccount);

// Dashboard
router.get('/dashboard', getUserDashboard);

// Favorites
router.get('/favorites', getFavorites);
router.post('/favorites', addToFavorites);
router.delete('/favorites/:productId', removeFromFavorites);

module.exports = router;
