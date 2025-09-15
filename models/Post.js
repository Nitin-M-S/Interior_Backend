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

const postSchema = new mongoose.Schema({
    vendorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor',
        required: true
    },
    video_public_id: {
        type: String,
        default: ""
    },
    videoURL: {
        type: String,
        default: ""
    },
    caption: {
        type: String,
        default: ''
    },
    likes: {
        type: Number,
        default: 0
    },
    comments_count: {
        type: Number,
        default: 0
    },
    created_at: {
        type: Date,
        default: Date.now
    },
    updated_at: {
        type: Date,
        default: Date.now
    },
    views: {
        type: Number,
        default: 0,
    },
    tags: [
        {
            type: String,
            enum: INTERIOR_TAGS,
        },
    ],

});

postSchema.index({ vendorId: 1 });

postSchema.pre('save', function (next) {
    this.updated_at = Date.now();
    next();
});

const Post = mongoose.model('Post', postSchema);

module.exports = Post;
