const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
	{
		firebaseUid: {
			type: String,
			required: true,
			unique: true,
		},
		name: {
			type: String,
			required: true,
		},
		email: {
			type: String,
			required: true,
			unique: true,
		},
		phone: {
			type: String,
			required: function () {
				return !this.authProvider || this.authProvider === 'email';
			},
		},
		authProvider: {
			type: String,
			enum: ['email', 'google', 'apple'],
			default: 'email',
		},
		profileImage: {
			type: String,
			default: '',
		},
		gender: {
			type: String,
			enum: ['Male', 'Female', 'Other'],
		},
		dob: {
			type: Date,
		},
		address: {
			type: String,
		},
		city: {
			type: String,
		},
		state: {
			type: String,
		},
		pincode: {
			type: String,
		},
		country: {
			type: String,
			default: 'India',
		},
		role: {
			type: String,
			default: 'user',
		},
		isVerified: {
			type: Boolean,
			default: false,
		},
		favorites: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: 'Product',
			},
		],
		reviews: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: 'Review',
			},
		],
		messagesSent: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: 'Message',
			},
		],
		orders: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: 'Order',
			},
		],
		status: {
			type: String,
			enum: ['active', 'inactive', 'suspended'],
			default: 'active',
		},
		fcmToken: {
			type: String,
			default: null,
		},
		lastLoginAt: {
			type: Date,
		},
	},
	{
		timestamps: true,
	}
);

module.exports = mongoose.model('User', userSchema);
