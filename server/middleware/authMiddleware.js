const asyncHandler = require('express-async-handler');
const { auth, db } = require('../config/firebase');

const protect = asyncHandler(async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            token = req.headers.authorization.split(' ')[1];

            // Verify Firebase ID Token
            const decodedToken = await auth.verifyIdToken(token);

            // Attach user data from Firestore
            const userDoc = await db.collection('users').doc(decodedToken.uid).get();

            if (userDoc.exists) {
                req.user = { _id: userDoc.id, ...userDoc.data(), uid: decodedToken.uid };
            } else {
                // If user exists in Auth but not Firestore, maybe allow minimal access or create?
                // For now, strict: must exist in Firestore (assuming created on registration)
                // OR we can default to non-admin.
                req.user = { _id: decodedToken.uid, uid: decodedToken.uid, isAdmin: false };
            }

            next();
        } catch (error) {
            console.error(error);
            res.status(401);
            throw new Error('Not authorized, token failed: ' + error.message);
        }
    }

    if (!token) {
        res.status(401);
        throw new Error('Not authorized, no token');
    }
});

const admin = (req, res, next) => {
    if (req.user && req.user.isAdmin) {
        next();
    } else {
        res.status(401);
        throw new Error('Not authorized as an admin');
    }
};

module.exports = { protect, admin };
