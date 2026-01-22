const asyncHandler = require('express-async-handler');
const { db, auth } = require('../config/firebase');

// @desc    Auth user (Legacy/Placeholder)
// @route   POST /api/users/login
// @access  Public
const authUser = asyncHandler(async (req, res) => {
    // In Firebase, Client SDK handles login and gets ID token.
    res.status(400).json({ message: 'Use Firebase Client SDK for login' });
});

// @desc    Register a new user (Sync)
// @route   POST /api/users
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
    const { name, email, uid } = req.body; // Expect UID from client

    if (!uid) {
        res.status(400);
        throw new Error('User UID required');
    }

    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (userDoc.exists) {
        res.status(400);
        throw new Error('User already exists');
    }

    const userData = {
        name,
        email,
        isAdmin: false, // Default
        createdAt: new Date().toISOString(),
        addresses: [] // Initialize empty address array (or use subcollection)
    };

    await userRef.set(userData);

    res.status(201).json({
        _id: uid,
        ...userData,
        token: req.headers.authorization ? req.headers.authorization.split(' ')[1] : 'client-managed'
    });
});

// @desc    Get user shipping addresses
// @route   GET /api/users/profile/addresses
// @access  Private
const getAddresses = asyncHandler(async (req, res) => {
    const snapshot = await db.collection('users').doc(req.user.uid).collection('addresses').get();
    const addresses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(addresses);
});

// @desc    Add a new shipping address
// @route   POST /api/users/profile/addresses
// @access  Private
const addAddress = asyncHandler(async (req, res) => {
    const { fullName, phoneNumber, address, city, postalCode, country, isDefault } = req.body;

    const newAddress = {
        fullName,
        phoneNumber,
        address,
        city,
        postalCode,
        country,
        isDefault: isDefault || false,
        createdAt: new Date().toISOString()
    };

    // If setting as default, unset others?
    // For simplicity: Add it, user can simplify logic on frontend or here
    // If logic needed:
    if (isDefault) {
        const snapshot = await db.collection('users').doc(req.user.uid).collection('addresses').get();
        const batch = db.batch();
        snapshot.docs.forEach(doc => {
            batch.update(doc.ref, { isDefault: false });
        });
        await batch.commit();
    }

    const docRef = await db.collection('users').doc(req.user.uid).collection('addresses').add(newAddress);
    res.status(201).json({ id: docRef.id, ...newAddress });
});

// @desc    Delete shipping address
// @route   DELETE /api/users/profile/addresses/:id
// @access  Private
const deleteAddress = asyncHandler(async (req, res) => {
    await db.collection('users').doc(req.user.uid).collection('addresses').doc(req.params.id).delete();
    res.json({ message: 'Address removed' });
});

module.exports = { authUser, registerUser, getAddresses, addAddress, deleteAddress };
