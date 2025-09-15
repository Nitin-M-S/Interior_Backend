const mongoose = require('mongoose');
const INTERIOR_TAGS = [
	'Modern',
	'Contemporary',
	'Traditional',
	'Minimalist',
	'Industrial',
	'Scandinavian',
	'Mid-Century',
	'Victorian',
	'Art Deco',
	'Bohemian',
	'Rustic',
	'Farmhouse',
	'Mediterranean',
	'Colonial',
	'Eclectic',
	'Transitional',
	'Glam',
	'Coastal',
	'Country',
	'Urban',
	'Luxury',
	'Budget-Friendly',
	'Sustainable',
	'Smart Home',
	'Open Concept',
	'Space Saving',
	'Custom Built',
	'Renovation',
	'New Construction',
	'Commercial',
];
const productSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: true,
		},
		category: {
			type: String,
			required: true,
			validate: {
				validator: async function (categoryTitle) {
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

		vendorId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Vendor',
			required: true,
		},
		vendorName: {
			type: String,
			required: true,
		},
		priceRange: {
			min: Number,
			max: Number,
			currency: {
				type: String,
				default: 'INR',
			},
		},
		shortDescription: {
			type: String,
			required: true,
		},
		fullDescription: {
			type: String,
			required: false,
			default: '',
		},
		thumbnailImage: {
			url: { type: String},
			public_id: { type: String },
			type: { type: String, enum: ['image', 'video'], default: 'image' }
		},
		gallery: [
			{
				url: { type: String },
				public_id: { type: String },
				type: {
					type: String,
					enum: ['image', 'video'],
					required: true
				}
			}
		],
		features: [
			{
				type: String,
				required: false
			},
		],
		exclusions: [
			{
				type: String,
			},
		],
		serviceAvailability: {
			type: String,
			enum: ['Weekdays', 'Weekends', '24x7'],
			default: 'Weekdays',
		},
		consultationFee: {
			type: Number,
			default: 0,
		},
		customizablePackages: {
			type: Boolean,
			default: false,
		},
		materialsUsed: [
			{
				type: String,
			},
		],
		dimensions: {
			length: Number,
			width: Number,
			height: Number,
			unit: {
				type: String,
				default: 'cm',
			},
		},
		durationEstimate: {
			type: String,
		},
		availableColors: [
			{
				type: String,
			},
		],
		productFeatures: [
			{
				type: String,
			},
		],
		tags: [
			{
				type: String,
				enum: INTERIOR_TAGS,
				validate: {
					validator: function (tag) {
						return INTERIOR_TAGS.includes(tag);
					},
					message:
						'Invalid interior design tag. Must be one of the predefined tags.',
				},
				required: false
			},
		],
		location: {
			serviceableAreas: [
				{
					type: String,
				},
			],
			cities: [
				{
					type: String,
				},
			],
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
		reviews: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: 'Review',
			},
		],
		status: {
			type: String,
			enum: ['active', 'inactive', 'draft'],
			default: 'active',
		},
		views: {
			type: Number,
			default: 0,
		},
	},
	{
		timestamps: true,
	}
);
productSchema.statics.getAvailableTags = function () {
	return INTERIOR_TAGS;
};
productSchema.index({ category: 1, status: 1 });
productSchema.index({ vendorId: 1 });

productSchema.methods.calculateRating = async function () {
	const Review = require('./Review');
	const reviews = await Review.find({ productId: this._id });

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

productSchema.statics.getValidCategories = async function () {
	const Category = mongoose.model('Category');
	const categories = await Category.find({ isActive: true }).select('title');
	return categories.map((cat) => cat.title);
};

module.exports = mongoose.model('Product', productSchema);
module.exports.INTERIOR_TAGS = INTERIOR_TAGS;
