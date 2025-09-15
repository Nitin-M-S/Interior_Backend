// models/Admin.js - PURE MONGODB ADMIN MODEL
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema({
	name: {
		type: String,
		required: true,
		trim: true,
	},
	email: {
		type: String,
		required: true,
		unique: true,
		lowercase: true,
		trim: true,
	},
	password: {
		type: String,
		required: true,
		minlength: 6,
	},
	role: {
		type: String,
		enum: ['admin', 'superadmin'],
		default: 'admin',
	},
	permissions: [
		{
			type: String,
			enum: [
				'manage_users',
				'manage_vendors',
				'manage_products',
				'manage_categories',
				'view_reports',
				'system_settings',
			],
		},
	],
	isActive: {
		type: Boolean,
		default: true,
	},
	lastLogin: {
		type: Date,
	},
	createdAt: {
		type: Date,
		default: Date.now,
	},
	updatedAt: {
		type: Date,
		default: Date.now,
	},
});

// Hash password before saving
adminSchema.pre('save', async function (next) {
	if (!this.isModified('password')) return next();

	try {
		const salt = await bcrypt.genSalt(12);
		this.password = await bcrypt.hash(this.password, salt);
		next();
	} catch (error) {
		next(error);
	}
});

// Compare password method
adminSchema.methods.comparePassword = async function (candidatePassword) {
	return await bcrypt.compare(candidatePassword, this.password);
};

// Update timestamp on save
adminSchema.pre('save', function (next) {
	this.updatedAt = Date.now();
	next();
});

module.exports = mongoose.model('Admin', adminSchema);
