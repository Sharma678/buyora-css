const mongoose = require('mongoose');

const homepageSectionSchema = mongoose.Schema(
    {
        type: {
            type: String,
            required: true,
            enum: ['hero_slider', 'product_grid', 'feature_block'],
        },
        title: {
            type: String,
            required: true,
        },
        content: {
            type: mongoose.Schema.Types.Mixed, // Flexible content based on type
            required: true,
        },
        order: {
            type: Number,
            required: true,
            default: 0,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

const HomepageSection = mongoose.model('HomepageSection', homepageSectionSchema);

module.exports = HomepageSection;
