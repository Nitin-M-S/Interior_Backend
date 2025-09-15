const Message = require('../models/Message');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const { validationResult } = require('express-validator');

const sendMessage = async (req, res) => {
	try {
		const errors = validationResult(req);
		if (!errors.isEmpty()) {
			return res.status(400).json({
				success: false,
				message: 'Validation failed',
				errors: errors.array(),
			});
		}

		let sender = await User.findOne({ firebaseUid: req.user.uid });
		let senderType = 'user';

		if (!sender) {
			sender = await Vendor.findOne({ firebaseUid: req.user.uid });
			senderType = 'vendor';
		}

		if (!sender) {
			return res.status(404).json({
				success: false,
				message: 'Sender not found',
			});
		}

		const { vendorId, productId, message } = req.body;

		const vendor = await Vendor.findById(vendorId);
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		if (productId) {
			const product = await Product.findById(productId);
			if (!product) {
				return res.status(404).json({
					success: false,
					message: 'Product not found',
				});
			}
		}
		const messageData = {
			vendorId,
			userId: sender._id,
			productId,
			name: sender.name,
			email: sender.email,
			message,
		};
		const phoneValue = sender.phone || sender.location?.phone || req.body.phone;
		if (phoneValue && phoneValue.trim() !== '') {
			messageData.phone = phoneValue;
		} else {
			messageData.phone = 'Not provided';
		}
		const pincodeValue =
			sender.pincode || sender.location?.pincode || req.body.pincode;
		if (pincodeValue && pincodeValue.trim() !== '') {
			messageData.pincode = pincodeValue;
		} else {
			messageData.pincode = 'Not provided';
		}

		const newMessage = new Message(messageData);
		await newMessage.save();

		if (sender.messagesSent) {
			sender.messagesSent.push(newMessage._id);
			await sender.save();
		}

		res.status(201).json({
			success: true,
			message: 'Message sent successfully',
			data: {
				messageId: newMessage._id,
				senderType,
			},
		});
	} catch (error) {
		console.error('Send message error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

const getVendorMessages = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({ message: 'Vendor not found' });
		}

		const { page = 1, limit = 10, status } = req.query;
		const query = { vendorId: vendor._id };

		if (status) query.status = status;

		const messages = await Message.find(query)
			.sort({ createdAt: -1 })
			.limit(limit * 1)
			.skip((page - 1) * limit)
			.populate('userId', 'name email phone profileImage')
			.populate('productId', 'name thumbnailImage');

		const total = await Message.countDocuments(query);

		res.json({
			messages,
			totalPages: Math.ceil(total / limit),
			currentPage: parseInt(page),
			total,
		});
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const getUserMessages = async (req, res) => {
	try {
		const user = await User.findOne({ firebaseUid: req.user.uid });
		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		const { page = 1, limit = 10 } = req.query;

		const messages = await Message.find({ userId: user._id })
			.sort({ createdAt: -1 })
			.limit(limit * 1)
			.skip((page - 1) * limit)
			.populate('vendorId', 'name title professionType')
			.populate('productId', 'name thumbnailImage');

		const total = await Message.countDocuments({ userId: user._id });

		res.json({
			messages,
			totalPages: Math.ceil(total / limit),
			currentPage: parseInt(page),
			total,
		});
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const markMessageAsRead = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({ message: 'Vendor not found' });
		}

		const message = await Message.findOne({
			_id: req.params.id,
			vendorId: vendor._id,
		});

		if (!message) {
			return res
				.status(404)
				.json({ message: 'Message not found or unauthorized' });
		}

		message.status = 'read';
		await message.save();

		res.json({ message: 'Message marked as read' });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const replyToMessage = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({ message: 'Vendor not found' });
		}

		const message = await Message.findOne({
			_id: req.params.id,
			vendorId: vendor._id,
		});

		if (!message) {
			return res
				.status(404)
				.json({ message: 'Message not found or unauthorized' });
		}

		const { replyMessage } = req.body;

		message.reply = {
			message: replyMessage,
			repliedAt: new Date(),
		};
		message.status = 'replied';

		await message.save();

		res.json({ message: 'Reply sent successfully' });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

const deleteMessage = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({ message: 'Vendor not found' });
		}

		const message = await Message.findOne({
			_id: req.params.id,
			vendorId: vendor._id,
		});

		if (!message) {
			return res
				.status(404)
				.json({ message: 'Message not found or unauthorized' });
		}

		await Message.findByIdAndDelete(req.params.id);

		res.json({ message: 'Message deleted successfully' });
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

// Get message statistics for vendor
const getVendorMessageStats = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Calculate different date ranges
		const now = new Date();
		const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
		const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
		const thisMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

		// Get comprehensive message statistics
		const [
			totalMessages,
			unreadMessages,
			readMessages,
			repliedMessages,
			todayMessages,
			thisWeekMessages,
			thisMonthMessages,
			messagesByStatus,
		] = await Promise.all([
			Message.countDocuments({ vendorId: vendor._id }),
			Message.countDocuments({ vendorId: vendor._id, status: 'unread' }),
			Message.countDocuments({ vendorId: vendor._id, status: 'read' }),
			Message.countDocuments({ vendorId: vendor._id, status: 'replied' }),
			Message.countDocuments({
				vendorId: vendor._id,
				createdAt: { $gte: today },
			}),
			Message.countDocuments({
				vendorId: vendor._id,
				createdAt: { $gte: thisWeek },
			}),
			Message.countDocuments({
				vendorId: vendor._id,
				createdAt: { $gte: thisMonth },
			}),
			Message.aggregate([
				{ $match: { vendorId: vendor._id } },
				{ $group: { _id: '$status', count: { $sum: 1 } } },
			]),
		]);

		// Calculate response rate
		const responseRate =
			totalMessages > 0
				? ((repliedMessages / totalMessages) * 100).toFixed(1)
				: 0;

		// Get top products that generate most messages
		const topProducts = await Message.aggregate([
			{ $match: { vendorId: vendor._id, productId: { $ne: null } } },
			{ $group: { _id: '$productId', count: { $sum: 1 } } },
			{ $sort: { count: -1 } },
			{ $limit: 5 },
			{
				$lookup: {
					from: 'products',
					localField: '_id',
					foreignField: '_id',
					as: 'product',
				},
			},
			{
				$project: {
					productId: '$_id',
					messageCount: '$count',
					productName: { $arrayElemAt: ['$product.name', 0] },
				},
			},
		]);

		// Calculate average response time (if you track response times)
		const avgResponseTime = vendor.averageResponseTime || 'N/A';

		// Format status breakdown
		const statusBreakdown = messagesByStatus.reduce((acc, item) => {
			acc[item._id] = item.count;
			return acc;
		}, {});

		const messageStats = {
			overview: {
				totalMessages,
				unreadMessages,
				readMessages,
				repliedMessages,
				responseRate: `${responseRate}%`,
				averageResponseTime: avgResponseTime,
			},
			timeBreakdown: {
				today: todayMessages,
				thisWeek: thisWeekMessages,
				thisMonth: thisMonthMessages,
			},
			statusBreakdown: {
				unread: statusBreakdown.unread || 0,
				read: statusBreakdown.read || 0,
				replied: statusBreakdown.replied || 0,
			},
			topProducts: topProducts,
			performance: {
				responseRate: parseFloat(responseRate),
				totalConversations: totalMessages,
				activeConversations: unreadMessages + readMessages,
				completedConversations: repliedMessages,
			},
		};

		res.json({
			success: true,
			data: {
				stats: messageStats,
				vendor: {
					id: vendor._id,
					name: vendor.name,
				},
			},
		});
	} catch (error) {
		console.error('Get vendor message stats error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

// Get unread message count for vendor
const getVendorUnreadCount = async (req, res) => {
	try {
		const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor not found',
			});
		}

		// Get unread message count
		const unreadCount = await Message.countDocuments({
			vendorId: vendor._id,
			status: 'unread',
		});

		// Get recent unread messages for additional context
		const recentUnread = await Message.find({
			vendorId: vendor._id,
			status: 'unread',
		})
			.sort({ createdAt: -1 })
			.limit(5)
			.populate('userId', 'name profileImage')
			.populate('productId', 'name')
			.select('message name email createdAt productId userId');

		// Calculate urgency (messages older than 24 hours)
		const urgentMessages = await Message.countDocuments({
			vendorId: vendor._id,
			status: 'unread',
			createdAt: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
		});

		res.json({
			success: true,
			data: {
				unreadCount,
				urgentCount: urgentMessages,
				recentUnread,
				vendor: {
					id: vendor._id,
					name: vendor.name,
				},
				lastUpdated: new Date().toISOString(),
			},
		});
	} catch (error) {
		console.error('Get vendor unread count error:', error);
		res.status(500).json({
			success: false,
			message: 'Server error',
			error: error.message,
		});
	}
};

module.exports = {
	sendMessage,
	getVendorMessages,
	getUserMessages,
	markMessageAsRead,
	replyToMessage,
	getVendorMessageStats,
	getVendorUnreadCount,
	deleteMessage,
};
