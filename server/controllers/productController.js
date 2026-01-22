const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');
const logActivity = require('../utils/logger');

// Helper to convert Firestore snapshot to array
const snapshotToArray = (snapshot) => {
    const list = [];
    snapshot.forEach((doc) => {
        list.push({ _id: doc.id, ...doc.data() });
    });
    return list;
};

// @desc    Fetch all products with filters, sort, pagination
// @route   GET /api/products
// @access  Public
const getProducts = asyncHandler(async (req, res) => {
    const pageSize = Number(req.query.pageSize) || 12;
    let query = db.collection('products');

    const snapshot = await query.get();
    let products = snapshotToArray(snapshot);

    // Filter active only for public view
    products = products.filter(p => p.isActive !== false);

    if (req.query.keyword) {
        const keyword = req.query.keyword.toLowerCase();
        products = products.filter(p =>
            p.name.toLowerCase().includes(keyword) ||
            String(p.sku).includes(keyword)
        );
    }

    if (req.query.category) {
        const cat = req.query.category;
        // Check if cat is ID or Name? Usually ID.
        products = products.filter(p => p.category === cat || (p.category && p.category._id === cat));
    }

    if (req.query.minPrice) products = products.filter(p => p.price >= Number(req.query.minPrice));
    if (req.query.maxPrice) products = products.filter(p => p.price <= Number(req.query.maxPrice));

    if (req.query.sort) {
        if (req.query.sort === 'price_asc') products.sort((a, b) => a.price - b.price);
        else if (req.query.sort === 'price_desc') products.sort((a, b) => b.price - a.price);
        else if (req.query.sort === 'newest') products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    const count = products.length;
    const page = Number(req.query.pageNumber) || 1;
    const start = (page - 1) * pageSize;
    const paginatedProducts = products.slice(start, start + pageSize);

    res.json({ products: paginatedProducts, page, pages: Math.ceil(count / pageSize) });
});

// @desc    Fetch all products (Admin)
// @route   GET /api/products/all
// @access  Private/Admin
const getAdminProducts = asyncHandler(async (req, res) => {
    const query = db.collection('products');
    const snapshot = await query.get();
    let products = snapshotToArray(snapshot);

    // No filtering for isActive

    // Keep sort logic if needed
    products.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ products });
});

// @desc    Fetch single product
// @route   GET /api/products/:id
// @access  Public
const getProductById = asyncHandler(async (req, res) => {
    const doc = await db.collection('products').doc(req.params.id).get();

    if (doc.exists) {
        const data = doc.data();

        // If inactive, return 404 unless admin tries to view it via some admin API?
        // But this is public API.
        // We can check if req.user is admin, but public route usually doesn't have req.user populated if middleware not used.
        // For now, strict: if inactive, it is 404.
        if (data.isActive === false) {
            res.status(404);
            throw new Error('Product not found');
        }

        let categoryData = data.category;
        if (typeof data.category === 'string') {
            const catDoc = await db.collection('categories').doc(data.category).get();
            if (catDoc.exists) {
                categoryData = { _id: catDoc.id, ...catDoc.data() };
            }
        }
        res.json({ _id: doc.id, ...data, category: categoryData });
    } else {
        res.status(404);
        throw new Error('Product not found');
    }
});

// @desc    Create a product
// @route   POST /api/products
// @access  Private/Admin
const createProduct = asyncHandler(async (req, res) => {
    const productRef = db.collection('products').doc();
    await db.runTransaction(async (t) => {
        const counterRef = db.collection('counters').doc('productSku');
        const counterDoc = await t.get(counterRef);
        let newSku = 1000;

        if (counterDoc.exists) {
            newSku = counterDoc.data().current + 1;
            t.update(counterRef, { current: newSku });
        } else {
            t.set(counterRef, { current: 1000 });
        }

        const newProduct = {
            name: 'Sample Name',
            price: 0,
            user: req.user.uid,
            image: 'https://via.placeholder.com/300',
            brand: 'Sample Brand',
            category: null,
            countInStock: 0,
            numReviews: 0,
            description: 'Sample description',
            sku: newSku,
            createdAt: new Date().toISOString(),
            isActive: true
        };
        t.set(productRef, newProduct);
    });

    await logActivity(req.user.uid, 'CREATE_PRODUCT', { productId: productRef.id });

    const doc = await productRef.get();
    res.status(201).json({ _id: doc.id, ...doc.data() });
});

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = asyncHandler(async (req, res) => {
    const { name, price, description, image, brand, category, countInStock, isActive } = req.body;
    const productRef = db.collection('products').doc(req.params.id);
    const doc = await productRef.get();

    if (doc.exists) {
        const updates = {
            name: name ?? doc.data().name,
            price: price ?? doc.data().price,
            description: description ?? doc.data().description,
            image: image ?? doc.data().image,
            brand: brand ?? doc.data().brand,
            category: category ?? doc.data().category,
            countInStock: countInStock ?? doc.data().countInStock,
            isActive: isActive ?? doc.data().isActive,
            updatedAt: new Date().toISOString()
        };
        await productRef.update(updates);
        await logActivity(req.user.uid, 'UPDATE_PRODUCT', { productId: doc.id, ...updates });
        res.json({ _id: doc.id, ...updates });
    } else {
        res.status(404);
        throw new Error('Product not found');
    }
});

// @desc    Create products in bulk
// @route   POST /api/products/bulk
// @access  Private/Admin
const createProductsBulk = asyncHandler(async (req, res) => {
    const { products } = req.body;
    if (!Array.isArray(products) || products.length === 0) {
        res.status(400);
        throw new Error('No products provided');
    }

    const results = [];
    await db.runTransaction(async (t) => {
        const counterRef = db.collection('counters').doc('productSku');
        const counterDoc = await t.get(counterRef);
        let nextSku = counterDoc.exists ? counterDoc.data().current + 1 : 1000;

        for (const p of products) {
            const productRef = db.collection('products').doc();
            const newProduct = {
                name: p.name || 'Bulk Product',
                price: Number(p.price) || 0,
                user: req.user.uid,
                image: p.image || 'https://via.placeholder.com/300',
                brand: p.brand || 'Generic',
                category: p.category || null,
                countInStock: Number(p.countInStock) || 0,
                description: p.description || '',
                sku: nextSku++,
                isActive: true,
                createdAt: new Date().toISOString()
            };
            t.set(productRef, newProduct);
            results.push({ _id: productRef.id, name: newProduct.name, sku: newProduct.sku });
        }
        t.update(counterRef, { current: nextSku - 1 });
    });

    res.status(201).json(results);
});

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = asyncHandler(async (req, res) => {
    const productRef = db.collection('products').doc(req.params.id);
    const doc = await productRef.get();

    if (doc.exists) {
        await productRef.delete();
        await logActivity(req.user.uid, 'DELETE_PRODUCT', { productId: req.params.id, name: doc.data().name });
        res.json({ message: 'Product removed' });
    } else {
        res.status(404);
        throw new Error('Product not found');
    }
});

module.exports = {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    createProductsBulk,
    deleteProduct,
    getAdminProducts
};
