const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema(
	{
		firebaseUid: {
			type: String,
			required: true,
			unique: true,
		},
		title: {
			type: String,
			required: true,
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
			required: true,
		},
		professionType: {
			type: String,
			enum: [
				'Interior Designer',
				'Architect',
				'Contractor',
				'Furniture Dealer',
				'Decorator',
				'Home Stylist',
				'Space Planner',
			],
			required: true,
		},
		rating: {
			type: Number,
			default: 0,
			min: 0,
			max: 5,
		},
		reviewCount: {
			type: Number,
			default: 0,
		},
		license: {
			type: String,
			required: true,
		},
		about: {
			type: String,
			required: true,
		},
		credentials: [
			{
				type: String,
			},
		],
		location: {
			pincode: String,
			city: String,
			state: String,
			geo: {
				type: {
					type: String,
					enum: ['Point'],
					default: 'Point',
				},
				coordinates: {
					type: [Number],
					default: [0, 0],
					validate: {
						validator: function (coordinates) {
							return (
								coordinates.length === 2 &&
								coordinates[0] >= -180 &&
								coordinates[0] <= 180 &&
								coordinates[1] >= -90 &&
								coordinates[1] <= 90
							);
						},
						message:
							'Coordinates must be [longitude, latitude] within valid ranges',
					},
				},
			},
		},

		categories: [
			{
				type: String,
				validate: {
					validator: async function (categoryTitle) {
						if (
							this.isNew &&
							this.firebaseUid &&
							this.firebaseUid.startsWith('admin_')
						) {
							return true;
						}

						const Category = mongoose.model('Category');
						const category = await Category.findOne({
							title: categoryTitle,
							isActive: true,
						});
						return !!category;
					},
					message: 'Category must exist in the Category collection',
				},
			},
		],

		projectTypes: [
			{
				type: String,
				enum: [
					'Residential',
					'Commercial',
					'Industrial',
					'Hospitality', // ✅ Added
					'Healthcare', // ✅ Added - this was missing!
					'Educational', // ✅ Added
					'Retail', // ✅ Added
					'Office', // ✅ Added
				],
			},
		],
		styles: [
			{
				type: String,
				enum: [
					'Modern',
					'Traditional',
					'Contemporary',
					'Minimalist',
					'Industrial',
					'Scandinavian',
					'Indian',
					'European',
					'Bohemian', // ✅ Added
					'Art Deco', // ✅ Added
					'Mediterranean', // ✅ Added
					'Rustic', // ✅ Added
				],
			},
		],
		businessHighlights: [
			{
				type: String,
			},
		],
		languages: [
			{
				type: String,
			},
		],
		budgetLevel: {
			type: String,
			enum: ['Low', 'Medium', 'High'],
			default: 'Medium',
		},
		images: {
			profileImage: String,
			coverImage: String,
			portfolio: [String],
		},
		role: {
			type: String,
			default: 'vendor',
		},
		status: {
			type: String,
			enum: ['active', 'inactive', 'suspended', 'pending'],
			default: 'pending',
		},
		isVerified: {
			type: Boolean,
			default: false,
		},
		reviews: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: 'Review',
			},
		],
		products: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: 'Product',
			},
		],
		posts:[
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: 'Post'
			}
		],
		fcmToken: {
			type: String,
			default: null,
		},
		lastLoginAt: {
			type: Date,
		},
		isOnline: {
			type: Boolean,
			default: false,
		},
		rejectionReason: {
			type: String,
			default: '',
		},
	},
	{
		timestamps: true,
	}
);

vendorSchema.index({ 'location.geo': '2dsphere' });

// Calculate average rating
vendorSchema.methods.calculateRating = async function () {
	const Review = require('./Review');
	const reviews = await Review.find({ vendorId: this._id });

	if (reviews.length === 0) {
		this.rating = 0;
		this.reviewCount = 0;
	} else {
		const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
		this.rating = totalRating / reviews.length;
		this.reviewCount = reviews.length;
	}

	await this.save();
};
vendorSchema.statics.getValidCategories = async function () {
	const Category = mongoose.model('Category');
	const categories = await Category.find({ isActive: true }).select('title');
	return categories.map((cat) => cat.title);
};
module.exports = mongoose.model('Vendor', vendorSchema);
