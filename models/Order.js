const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		vendorId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Vendor',
			required: true,
		},
		productId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Product',
			required: true,
		},
		orderNumber: {
			type: String,
			unique: true,
			required: true,
		},
		customerInfo: {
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
			address: {
				type: String,
				required: true,
			},
			city: {
				type: String,
				required: true,
			},
			state: {
				type: String,
				required: true,
			},
			pincode: {
				type: String,
				required: true,
			},
		},
		serviceDetails: {
			serviceName: String,
			description: String,
			specifications: [String],
			dimensions: String,
			timeline: String,
		},
		pricing: {
			basePrice: {
				type: Number,
				required: true,
			},
			consultationFee: {
				type: Number,
				default: 0,
			},
			additionalCharges: [
				{
					description: String,
					amount: Number,
				},
			],
			discount: {
				type: Number,
				default: 0,
			},
			totalAmount: {
				type: Number,
				required: true,
			},
			currency: {
				type: String,
				default: 'INR',
			},
		},
		status: {
			type: String,
			enum: [
				'pending',
				'confirmed',
				'in_progress',
				'design_review',
				'material_procurement',
				'installation',
				'completed',
				'cancelled',
				'refunded',
			],
			default: 'pending',
		},
		paymentStatus: {
			type: String,
			enum: ['pending', 'partial', 'completed', 'refunded'],
			default: 'pending',
		},
		paymentMethod: {
			type: String,
			enum: ['cash', 'card', 'upi', 'bank_transfer', 'cheque'],
		},
		milestones: [
			{
				title: String,
				description: String,
				dueDate: Date,
				completedAt: Date,
				status: {
					type: String,
					enum: ['pending', 'in_progress', 'completed'],
					default: 'pending',
				},
			},
		],
		timeline: {
			startDate: Date,
			expectedCompletionDate: Date,
			actualCompletionDate: Date,
		},
		notes: [
			{
				author: String,
				message: String,
				createdAt: {
					type: Date,
					default: Date.now,
				},
			},
		],
		attachments: [
			{
				type: String, // URLs to uploaded files
			},
		],
		reviews: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: 'Review',
			},
		],
	},
	{
		timestamps: true,
	}
);

// Generate order number
orderSchema.pre('save', async function (next) {
	if (!this.orderNumber) {
		const count = await mongoose.model('Order').countDocuments();
		this.orderNumber = `ORD${Date.now()}${String(count + 1).padStart(4, '0')}`;
	}
	next();
});

module.exports = mongoose.model('Order', orderSchema);
