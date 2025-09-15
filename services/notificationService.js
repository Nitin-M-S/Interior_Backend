const admin = require('firebase-admin');
const emailService = require('./emailService');

class NotificationService {
	static async sendPushNotification(tokens, title, body, data = {}) {
		try {
			const message = {
				notification: {
					title,
					body,
				},
				data,
				tokens,
			};

			const response = await admin.messaging().sendMulticast(message);

			return {
				success: true,
				successCount: response.successCount,
				failureCount: response.failureCount,
				responses: response.responses,
			};
		} catch (error) {
			throw new Error(`Failed to send push notification: ${error.message}`);
		}
	}

	static async notifyVendorNewMessage(vendorId, customerName, message) {
		try {
			const Vendor = require('../models/Vendor');
			const vendor = await Vendor.findById(vendorId);

			if (!vendor) {
				throw new Error('Vendor not found');
			}

			// Send email notification
			await emailService.sendNewMessageNotification(
				vendor.email,
				customerName,
				message
			);

			// Send push notification if vendor has FCM token
			if (vendor.fcmToken) {
				await this.sendPushNotification(
					[vendor.fcmToken],
					'New Customer Inquiry',
					`${customerName} sent you a message`,
					{ type: 'new_message', vendorId: vendorId.toString() }
				);
			}

			return { success: true };
		} catch (error) {
			throw new Error(`Failed to notify vendor: ${error.message}`);
		}
	}

	static async notifyCustomerOrderUpdate(orderId, status) {
		try {
			const Order = require('../models/Order');
			const order = await Order.findById(orderId).populate('userId');

			if (!order) {
				throw new Error('Order not found');
			}

			const statusMessages = {
				confirmed: 'Your order has been confirmed',
				in_progress: 'Work on your order has started',
				completed: 'Your order has been completed',
			};

			const message =
				statusMessages[status] || 'Your order status has been updated';

			// Send email notification
			await emailService.sendOrderConfirmation(order.userId.email, {
				orderNumber: order.orderNumber,
				serviceName: order.serviceDetails.serviceName,
				vendorName: order.vendorId.name,
				totalAmount: order.pricing.totalAmount,
				status: message,
			});

			// Send push notification if user has FCM token
			if (order.userId.fcmToken) {
				await this.sendPushNotification(
					[order.userId.fcmToken],
					'Order Update',
					message,
					{ type: 'order_update', orderId: orderId.toString() }
				);
			}

			return { success: true };
		} catch (error) {
			throw new Error(`Failed to notify customer: ${error.message}`);
		}
	}

	static async notifyVendorNewReview(vendorId, reviewDetails) {
		try {
			const Vendor = require('../models/Vendor');
			const vendor = await Vendor.findById(vendorId);

			if (!vendor) {
				throw new Error('Vendor not found');
			}

			// Send email notification
			await emailService.sendReviewNotification(vendor.email, reviewDetails);

			// Send push notification if vendor has FCM token
			if (vendor.fcmToken) {
				await this.sendPushNotification(
					[vendor.fcmToken],
					'New Review Received',
					`You received a ${reviewDetails.rating}-star review`,
					{ type: 'new_review', vendorId: vendorId.toString() }
				);
			}

			return { success: true };
		} catch (error) {
			throw new Error(`Failed to notify vendor about review: ${error.message}`);
		}
	}

	static async broadcastAnnouncement(title, message, userType = 'all') {
		try {
			let users = [];

			if (userType === 'all') {
				const User = require('../models/User');
				const Vendor = require('../models/Vendor');
				const regularUsers = await User.find({ fcmToken: { $exists: true } });
				const vendors = await Vendor.find({ fcmToken: { $exists: true } });
				users = [...regularUsers, ...vendors];
			} else if (userType === 'vendors') {
				const Vendor = require('../models/Vendor');
				users = await Vendor.find({ fcmToken: { $exists: true } });
			} else if (userType === 'customers') {
				const User = require('../models/User');
				users = await User.find({ fcmToken: { $exists: true } });
			}

			const tokens = users
				.map((user) => user.fcmToken)
				.filter((token) => token);

			if (tokens.length === 0) {
				return { success: true, message: 'No users to notify' };
			}

			const result = await this.sendPushNotification(tokens, title, message, {
				type: 'announcement',
			});

			return result;
		} catch (error) {
			throw new Error(`Failed to broadcast announcement: ${error.message}`);
		}
	}

	static async notifyVendorNewMessage(vendorId, customerName, message) {
		try {
			const Vendor = require('../models/Vendor');
			const vendor = await Vendor.findById(vendorId);

			if (!vendor) {
				console.warn(`Vendor ${vendorId} not found for notification`);
				return { success: false, error: 'Vendor not found' };
			}

			// Send email notification with error handling
			try {
				await emailService.sendNewMessageNotification(
					vendor.email,
					customerName,
					message
				);
			} catch (emailError) {
				console.error('Email notification failed:', emailError);
			}

			if (vendor.fcmToken) {
				try {
					await this.sendPushNotification(
						[vendor.fcmToken],
						'New Customer Inquiry',
						`${customerName} sent you a message`,
						{ type: 'new_message', vendorId: vendorId.toString() }
					);
				} catch (pushError) {
					console.error('Push notification failed:', pushError);
				}
			}

			return { success: true };
		} catch (error) {
			console.error('Notification service error:', error);
			return { success: false, error: error.message };
		}
	}
}

module.exports = NotificationService;
