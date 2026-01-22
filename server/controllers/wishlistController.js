const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');

// @desc    Get user wishlist
// @route   GET /api/wishlist
// @access  Private
const getWishlist = asyncHandler(async (req, res) => {
    const userId = req.user.uid;
    const wishlistRef = db.collection('wishlists').doc(userId);
    const doc = await wishlistRef.get();

    if (doc.exists) {
        // Return array of items
        // We might want to "populate" product details.
        // Similar to cart, we can store minimized product info or fetch it.
        // For simplicity & speed, let's assume we store { productId, name, price, image }
        // BUT for a robust system, we should probably fetch current details or store refs.
        // Let's store minimized details to avoid N+1 queries for now, but in a real app check consistency.
        res.json(doc.data().items || []);
    } else {
        res.json([]);
    }
});

// @desc    Add item to wishlist
// @route   POST /api/wishlist
// @access  Private
const addToWishlist = asyncHandler(async (req, res) => {
    const userId = req.user.uid;
    const { productId, name, price, image } = req.body;

    const wishlistRef = db.collection('wishlists').doc(userId);
    const doc = await wishlistRef.get();

    let items = [];
    if (doc.exists) {
        items = doc.data().items || [];
    }

    const exists = items.find(x => x.product === productId);

    if (exists) {
        // Already in wishlist, maybe toggle off? Or just return success.
        // The prompt says "If product already exists -> do nothing or toggle state". 
        // A "toggle" endpoint typically handles both, but "add" usually implies ensure it exists.
        // Let's stick to "ensure it exists" here. If the frontend wants a toggle toggle behavior, it can check existence or we can make a toggle endpoint.
        // Commonly "POST" adds, "DELETE" removes.
        res.status(200).json(items);
        return;
    }

    const newItem = {
        product: productId,
        name,
        price,
        image,
        addedAt: new Date().toISOString()
    };

    items.push(newItem);

    await wishlistRef.set({ items }, { merge: true });
    res.status(201).json(items);
});

// @desc    Remove item from wishlist
// @route   DELETE /api/wishlist/:id
// @access  Private
const removeFromWishlist = asyncHandler(async (req, res) => {
    const userId = req.user.uid;
    const productId = req.params.id;

    const wishlistRef = db.collection('wishlists').doc(userId);
    const doc = await wishlistRef.get();

    if (doc.exists) {
        const items = doc.data().items || [];
        const newItems = items.filter(x => x.product !== productId);
        await wishlistRef.update({ items: newItems });
        res.json(newItems);
    } else {
        res.status(404);
        throw new Error('Wishlist not found');
    }
});

module.exports = {
    getWishlist,
    addToWishlist,
    removeFromWishlist
};
