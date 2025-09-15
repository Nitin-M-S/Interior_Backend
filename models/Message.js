const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
	{
		vendorId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Vendor',
			required: true,
		},
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		name: {
			type: String,
			required: true,
		},
		email: {
			type: String,
			required: true,
		},
		phone: {
			type: String,
			required: true,
		},
		pincode: {
			type: String,
			required: true,
		},
		message: {
			type: String,
			required: true,
		},
		productId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Product',
		},
		status: {
			type: String,
			enum: ['unread', 'read', 'replied'],
			default: 'unread',
		},
		reply: {
			message: String,
			repliedAt: Date,
		},
	},
	{
		timestamps: true,
	}
);

module.exports = mongoose.model('Message', messageSchema);
