const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
	{
		title: {
			type: String,
			required: true,
			trim: true,
		},
		slug: {
			type: String,
			required: true,
			lowercase: true,
		},
		description: {
			type: String,
			default: '',
		},
		imageUrl: {
			type: String,
			required: false,
		},
		type: {
			type: String,
			enum: ['room', 'service', 'style', 'feature','design','other'],
			default: 'room',
		},
		isActive: {
			type: Boolean,
			default: true,
		},
		displayOrder: {
			type: Number,
			default: 0,
		},

		createdBy: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Vendor',
			default: null,
		},
		categoryType: {
			type: String,
			enum: ['platform', 'vendor'],
			default: 'platform',
		},
		isGlobal: {
			type: Boolean,
			default: true,
		},
		vendorId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: 'Vendor',
			default: null,
		},

		metadata: {
			seoTitle: String,
			seoDescription: String,
			tags: [String],
		},
	},
	{
		timestamps: true,
	}
);

categorySchema.index({ type: 1, isActive: 1 });
categorySchema.index({ slug: 1 });
categorySchema.index({ displayOrder: 1 });
categorySchema.index({ vendorId: 1, isActive: 1 });
categorySchema.index({ categoryType: 1, isActive: 1 });

categorySchema.index({ title: 1, vendorId: 1 }, { unique: true });

categorySchema.pre('save', function (next) {
	if (this.isModified('title')) {
		const baseSlug = this.title
			.toLowerCase()
			.replace(/[^a-zA-Z0-9\s]/g, '')
			.replace(/\s+/g, '-');
		if (this.vendorId) {
			this.slug = `${baseSlug}-${this.vendorId}`;
		} else {
			this.slug = baseSlug;
		}
	}
	next();
});

categorySchema.virtual('designs', {
	ref: 'Product',
	localField: 'title',
	foreignField: 'category',
	count: true,
	match: { status: 'active' },
});

module.exports = mongoose.model('Category', categorySchema);
