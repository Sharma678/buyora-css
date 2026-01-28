const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');

// Helper to fetch details for cart items
const populateCartItems = async (items) => {
    const populatedItems = [];
    let totalPrice = 0;

    for (const item of items) {
        const productDoc = await db.collection('products').doc(item.product).get();
        if (productDoc.exists) {
            const productData = productDoc.data();
            // Basic stock validation - if out of stock, maybe mark it? 
            // For now, just return data.
            populatedItems.push({
                product: item.product,
                name: productData.name,
                image: productData.image,
                price: productData.price,
                category: productData.category, // Added for promotion calculation
                countInStock: productData.countInStock,
                qty: item.qty
            });
            totalPrice += productData.price * item.qty;
        }
    }
    return { items: populatedItems, totalPrice };
};

// @desc    Get user cart
// @route   GET /api/cart
// @access  Private
const getCart = asyncHandler(async (req, res) => {
    const userId = req.user.uid;
    const cartDoc = await db.collection('carts').doc(userId).get();

    if (cartDoc.exists) {
        const cartData = cartDoc.data();
        const { items, totalPrice } = await populateCartItems(cartData.items || []);
        res.json({ items, totalPrice });
    } else {
        // Return empty cart
        res.json({ items: [], totalPrice: 0 });
    }
});

// @desc    Add item to cart
// @route   POST /api/cart
// @access  Private
const addToCart = asyncHandler(async (req, res) => {
    const { productId, qty } = req.body;
    const userId = req.user.uid;
    const quantity = Number(qty);

    if (!productId || quantity <= 0) {
        res.status(400);
        throw new Error('Invalid product or quantity');
    }

    // Check product validity and stock
    const productDoc = await db.collection('products').doc(productId).get();
    if (!productDoc.exists) {
        res.status(404);
        throw new Error('Product not found');
    }
    const productData = productDoc.data();

    // We check stock availability against the *requested* total quantity later or now?
    // Let's check immediate availability for this add.
    if (productData.countInStock < quantity) {
        res.status(400);
        throw new Error('Insufficient stock');
    }

    const cartRef = db.collection('carts').doc(userId);

    await db.runTransaction(async (t) => {
        const doc = await t.get(cartRef);
        let newItems = [];

        if (doc.exists) {
            const data = doc.data();
            newItems = data.items || [];

            const existingItemIndex = newItems.findIndex(x => x.product === productId);

            if (existingItemIndex !== -1) {
                // Update qty
                const newQty = newItems[existingItemIndex].qty + quantity;
                // Check if total new qty exceeds stock
                if (newQty > productData.countInStock) {
                    throw new Error(`Cannot add ${quantity} more. Stock limit: ${productData.countInStock}, In Cart: ${newItems[existingItemIndex].qty}`);
                }
                newItems[existingItemIndex].qty = newQty;
            } else {
                newItems.push({ product: productId, qty: quantity });
            }
        } else {
            newItems = [{ product: productId, qty: quantity }];
        }

        t.set(cartRef, { user: userId, items: newItems, updatedAt: new Date().toISOString() }, { merge: true });
    });

    // Return updated cart
    const updatedDoc = await cartRef.get();
    const { items, totalPrice } = await populateCartItems(updatedDoc.data().items);
    res.json({ items, totalPrice });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/:id
// @access  Private
const updateCartItem = asyncHandler(async (req, res) => {
    const productId = req.params.id;
    const { qty } = req.body;
    const quantity = Number(qty);
    const userId = req.user.uid;

    if (quantity < 0) { // 0 could mean remove?
        res.status(400);
        throw new Error('Invalid quantity');
    }

    // Fetch product for stock check
    const productDoc = await db.collection('products').doc(productId).get();
    if (!productDoc.exists) {
        res.status(404);
        throw new Error('Product not found');
    }

    if (productDoc.data().countInStock < quantity) {
        res.status(400);
        throw new Error('Insufficient stock');
    }

    const cartRef = db.collection('carts').doc(userId);
    await db.runTransaction(async (t) => {
        const doc = await t.get(cartRef);
        if (!doc.exists) throw new Error('Cart not found');

        let items = doc.data().items || [];
        if (quantity === 0) {
            items = items.filter(x => x.product !== productId);
        } else {
            const index = items.findIndex(x => x.product === productId);
            if (index !== -1) {
                items[index].qty = quantity;
            }
        }
        t.update(cartRef, { items });
    });

    const updatedDoc = await cartRef.get();
    const { items, totalPrice } = await populateCartItems(updatedDoc.data().items);
    res.json({ items, totalPrice });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/:id
// @access  Private
const removeFromCart = asyncHandler(async (req, res) => {
    const productId = req.params.id;
    const userId = req.user.uid;

    const cartRef = db.collection('carts').doc(userId);
    await db.runTransaction(async (t) => {
        const doc = await t.get(cartRef);
        if (!doc.exists) return; // No cart, nothing to remove

        let items = doc.data().items || [];
        items = items.filter(x => x.product !== productId);
        t.update(cartRef, { items });
    });

    const updatedDoc = await cartRef.get();
    // Handle case if doc was deleted or empty? 
    // update doesn't delete doc.
    const itemsData = updatedDoc.exists ? updatedDoc.data().items : [];
    const { items, totalPrice } = await populateCartItems(itemsData);
    res.json({ items, totalPrice });
});

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private
const clearCart = asyncHandler(async (req, res) => {
    const userId = req.user.uid;
    await db.collection('carts').doc(userId).delete();
    res.json({ items: [], totalPrice: 0 });
});

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart
};
