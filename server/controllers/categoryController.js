const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');

// @desc    Get all categories
// @route   GET /api/categories
// @access  Public
const getCategories = asyncHandler(async (req, res) => {
    const snapshot = await db.collection('categories').get();
    const categories = [];
    snapshot.forEach(doc => categories.push({ _id: doc.id, ...doc.data() }));
    res.json(categories);
});

// @desc    Get single category
// @route   GET /api/categories/:id
// @access  Public
const getCategoryById = asyncHandler(async (req, res) => {
    const doc = await db.collection('categories').doc(req.params.id).get();
    if (doc.exists) {
        res.json({ _id: doc.id, ...doc.data() });
    } else {
        res.status(404);
        throw new Error('Category not found');
    }
});

// @desc    Create category
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = asyncHandler(async (req, res) => {
    const { name, description, parent } = req.body;

    const existing = await db.collection('categories').where('name', '==', name).get();
    if (!existing.empty) {
        res.status(400);
        throw new Error('Category already exists');
    }

    const newCat = {
        name,
        description,
        parent: parent || null,
        isActive: true,
        createdAt: new Date().toISOString()
    };

    const resRef = await db.collection('categories').add(newCat);
    res.status(201).json({ _id: resRef.id, ...newCat });
});

// @desc    Update category
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = asyncHandler(async (req, res) => {
    const { name, description, parent, isActive } = req.body;

    const catRef = db.collection('categories').doc(req.params.id);
    const doc = await catRef.get();

    if (doc.exists) {
        const updates = {
            name: name || doc.data().name,
            description: description || doc.data().description,
            parent: parent !== undefined ? parent : doc.data().parent,
            isActive: isActive !== undefined ? isActive : doc.data().isActive,
        };
        await catRef.update(updates);
        res.json({ _id: catRef.id, ...doc.data(), ...updates });
    } else {
        res.status(404);
        throw new Error('Category not found');
    }
});

module.exports = { getCategories, getCategoryById, createCategory, updateCategory };
