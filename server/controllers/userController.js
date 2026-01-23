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

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = asyncHandler(async (req, res) => {
    const userRef = db.collection('users').doc(req.user.uid);
    const userDoc = await userRef.get();

    if (userDoc.exists) {
        const { name, phoneNumber, email } = req.body;
        const updates = {};
        if (name) updates.name = name;
        if (phoneNumber) updates.phoneNumber = phoneNumber;
        // Email is tricky with Firebase Auth separate from Firestore. 
        // We update Firestore here. Client SDK handles Auth email update.
        if (email) updates.email = email;

        await userRef.update(updates);

        const updatedDoc = await userRef.get();
        res.json({
            _id: updatedDoc.id,
            ...updatedDoc.data(),
            // Ensure token is passed back if context needs it, mostly client already has it
        });
    } else {
        res.status(404);
        throw new Error('User not found');
    }
});

// @desc    Update shipping address
// @route   PUT /api/users/profile/addresses/:id
// @access  Private
const updateAddress = asyncHandler(async (req, res) => {
    const { isDefault, fullName, address, city, postalCode, country, phoneNumber } = req.body;
    const addressRef = db.collection('users').doc(req.user.uid).collection('addresses').doc(req.params.id);

    // If setting as default, unset others
    if (isDefault) {
        const snapshot = await db.collection('users').doc(req.user.uid).collection('addresses').get();
        const batch = db.batch();
        snapshot.docs.forEach(doc => {
            if (doc.id !== req.params.id) {
                batch.update(doc.ref, { isDefault: false });
            }
        });
        // Set current as default + any other updates
        const updates = { isDefault: true };
        if (fullName) updates.fullName = fullName;
        if (address) updates.address = address;
        if (city) updates.city = city;
        if (postalCode) updates.postalCode = postalCode;
        if (country) updates.country = country;
        if (phoneNumber) updates.phoneNumber = phoneNumber;

        batch.update(addressRef, updates);
        await batch.commit();
    } else {
        // Just update fields
        await addressRef.update(req.body);
    }

    // Return updated
    const updatedDoc = await addressRef.get();
    res.json({ id: updatedDoc.id, ...updatedDoc.data() });
});

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
const getUsers = asyncHandler(async (req, res) => {
    const snapshot = await db.collection('users').get();
    const users = snapshot.docs.map(doc => ({ _id: doc.id, ...doc.data() }));
    // Try to get last login from Auth user record if possible? 
    // Admin SDK can fetch user records. We have 'auth' exported from config.
    // 'auth' usually is the admin auth service.
    // Let's try to populate metadata.lastLogin

    const usersWithMeta = await Promise.all(users.map(async (user) => {
        try {
            const userRecord = await auth.getUser(user._id);
            return {
                ...user,
                lastLoginAt: userRecord.metadata.lastSignInTime,
                createdAt: userRecord.metadata.creationTime
            };
        } catch (e) {
            // User might be deleted in auth but exists in DB or vice versa
            return user;
        }
    }));

    res.json(usersWithMeta);
});

module.exports = { authUser, registerUser, getAddresses, addAddress, deleteAddress, updateUserProfile, updateAddress, getUsers };
