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
            name: name !== undefined ? name : doc.data().name,
            description: description !== undefined ? description : doc.data().description,
            // If parent is provided (even if null), use it. If undefined, keep existing.
            // But if request doesn't send it, it is undefined.
            // If frontend sends null explicitly, it works.
            // The issue is likely `parent` is undefined in req.body so we try to set it to undefined?
            // "parent !== undefined ? parent : doc.data().parent"
            // If parent is undefined in body, we use existing.
            // But if existing is undefined in Firestore? (should not happen if created correctly with null)
            // Fix: ensure we fallback to null if everything fails or ensure logic is sound.
            // User reported: Found "undefined" in field "parent".
            // This means `parent` variable really IS undefined, and we are seemingly trying to write it?
            // Ah, if `parent` is undefined, we use `doc.data().parent`. If that is also undefined (legacy data?), it errors.
            parent: parent !== undefined ? parent : (doc.data().parent || null),
            isActive: isActive !== undefined ? isActive : doc.data().isActive,
        };
        await catRef.update(updates);
        res.json({ _id: catRef.id, ...doc.data(), ...updates });
    } else {
        res.status(404);
        throw new Error('Category not found');
    }
});

// @desc    Delete category
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = asyncHandler(async (req, res) => {
    const catRef = db.collection('categories').doc(req.params.id);
    const doc = await catRef.get();

    if (doc.exists) {
        await catRef.delete();
        res.json({ message: 'Category removed' });
    } else {
        res.status(404);
        throw new Error('Category not found');
    }
});

module.exports = { getCategories, getCategoryById, createCategory, updateCategory, deleteCategory };
