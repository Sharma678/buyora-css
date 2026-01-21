const asyncHandler = require('express-async-handler');
const { db, auth } = require('../config/firebase');

// @desc    Auth user (Legacy/Placeholder)
// @route   POST /api/users/login
// @access  Public
const authUser = asyncHandler(async (req, res) => {
    // In Firebase, Client SDK handles login and gets ID token.
    // This endpoint might be used to sync/create a custom user doc in Firestore if needed,
    // OR we can just rely on middleware verification for other routes.
    // But existing frontend expects a response with 'token' and user info.
    // We should probably rely on Frontend sending the token it got from Firebase.
    // IF we want to keep the "login" form native to our site but backend-powered?
    // Start with Client SDK login.
    // So this endpoint is likely NOT USED by the new React Login Flow directly,
    // UNLESS we want to return the "User Profile" from Firestore given a valid token.

    // For now, return error telling client to use SDK? Or just be a stub?
    res.status(400).json({ message: 'Use Firebase Client SDK for login' });
});

// @desc    Register a new user (Sync)
// @route   POST /api/users
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
    // Frontend creates user in Firebase Auth.
    // Then calls this to create User Doc in Firestore.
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
        createdAt: new Date().toISOString()
    };

    await userRef.set(userData);

    res.status(201).json({
        _id: uid,
        ...userData,
        token: req.headers.authorization ? req.headers.authorization.split(' ')[1] : 'client-managed'
    });
});

module.exports = { authUser, registerUser };
