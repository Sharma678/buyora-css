const mongoose = require('mongoose');

const productSchema = mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
        name: {
            type: String,
            required: true,
        },
        sku: {
            type: Number,
            unique: true,
            required: true,
        },
        image: {
            type: String,
            required: true,
        },
        images: [
            {
                type: String,
            },
        ],
        brand: {
            type: String,
            required: true,
        },
        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Category',
            required: true,
        },
        description: {
            type: String,
            required: true,
        },
        price: {
            type: Number,
            required: true,
            default: 0,
        },
        countInStock: {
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

productSchema.pre('validate', async function () {
    if (!this.isNew || this.sku) return;

    try {
        const lastProduct = await mongoose.model('Product').findOne({}, {}, { sort: { sku: -1 } });
        this.sku = lastProduct && lastProduct.sku ? lastProduct.sku + 1 : 1000;
    } catch (err) {
        throw err;
    }
});

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
