const express = require('express');
const {
	sendMessage,
	getVendorMessages,
	getUserMessages,
	markMessageAsRead,
	replyToMessage,
	deleteMessage,
	// ✅ NEW IMPORTS
	getVendorMessageStats,
	getVendorUnreadCount,
} = require('../controllers/messageController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateMessage } = require('../middleware/validation');

const router = express.Router();

// ✅ FIXED: User routes (allow both user and vendor to send messages)
router.post(
	'/',
	authenticate,
	authorize('user', 'vendor', 'admin'),
	validateMessage,
	sendMessage
);
router.get(
	'/my-messages',
	authenticate,
	authorize('user', 'vendor', 'admin'),
	getUserMessages
);

// ✅ NEW: Vendor message statistics routes
router.get(
	'/vendor/stats',
	authenticate,
	authorize('vendor'),
	getVendorMessageStats
);
router.get(
	'/vendor/unread-count',
	authenticate,
	authorize('vendor'),
	getVendorUnreadCount
);

// Existing vendor routes
router.get(
	'/vendor/messages',
	authenticate,
	authorize('vendor'),
	getVendorMessages
);
router.patch('/:id/read', authenticate, authorize('vendor'), markMessageAsRead);
router.post('/:id/reply', authenticate, authorize('vendor'), replyToMessage);
router.delete('/:id', authenticate, authorize('vendor'), deleteMessage);

module.exports = router;
