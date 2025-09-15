const express = require('express');
const {
	register,
	login,
	getProfile,
	completeVendorRegistration,
} = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const {
	validateRegistration,
	validateLogin,
} = require('../middleware/validation');
const multer = require('multer');
const { validateVendorUpdate } = require('../middleware/validation');

const router = express.Router();
const upload = multer({
	storage: multer.memoryStorage(),
	limits: {
		fileSize: 5 * 1024 * 1024,
	},
});

router.post(
	'/complete-registration',
	upload.fields([
		{ name: 'profileImage', maxCount: 1 },
		{ name: 'coverImage', maxCount: 1 },
	]),
	completeVendorRegistration
);
router.post('/register', validateRegistration, register);
router.post('/login', validateLogin, login);
router.get('/profile', authenticate, getProfile);

module.exports = router;
