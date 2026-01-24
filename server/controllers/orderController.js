const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');

const { calculateProductPrice } = require('../utils/promotionCalculator');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const addOrderItems = asyncHandler(async (req, res) => {
    const inputOrderItems = req.body.orderItems; // Rename to avoid confusion
    const {
        shippingAddress,
        paymentMethod,
        couponCode // New field
    } = req.body;

    if (inputOrderItems && inputOrderItems.length === 0) {
        res.status(400);
        throw new Error('No order items');
    }

    // 1. Fetch Active Auto-Promotions (Non-transactional read is usually fine for config)
    // We filter for code == null (auto-applied)
    const now = new Date().toISOString();
    const promoSnapshot = await db.collection('promotions')
        .where('isActive', '==', true)
        .where('code', '==', null)
        .get();

    let activePromotions = [];
    promoSnapshot.forEach(doc => activePromotions.push({ _id: doc.id, ...doc.data() }));
    // Date filter
    activePromotions = activePromotions.filter(p => p.startDate <= now && (p.endDate >= now));

    // Transaction for stock deduction, coupon usage, and order creation
    await db.runTransaction(async (t) => {
        let calculatedItemsPrice = 0;
        const dbOrderItems = [];
        let couponRef = null;
        let couponData = null;

        // 2. Validate Coupon (Transactional Read)
        if (couponCode) {
            const couponQuery = await db.collection('promotions').where('code', '==', couponCode).get();
            if (!couponQuery.empty) {
                const doc = couponQuery.docs[0]; // Need to get reference for transaction
                couponRef = db.collection('promotions').doc(doc.id);
                // MUST read specifically using transaction
                const couponDoc = await t.get(couponRef);
                couponData = { _id: couponDoc.id, ...couponDoc.data() };

                // Validation
                if (!couponData.isActive) throw new Error('Coupon is inactive');
                if (couponData.startDate > now) throw new Error('Coupon not started');
                if (couponData.endDate < now) throw new Error('Coupon expired');
                if (couponData.usageLimit && (couponData.usedCount || 0) >= couponData.usageLimit) {
                    throw new Error('Coupon usage limit exceeded');
                }
            } else {
                throw new Error('Invalid coupon code');
            }
        }

        // 3. Process Items & Calculate Price
        for (const item of inputOrderItems) {
            const productRef = db.collection('products').doc(item.product);
            const productDoc = await t.get(productRef);

            if (!productDoc.exists) {
                throw new Error(`Product not found: ${item.name}`); // Use item.name for context
            }

            const product = productDoc.data();

            if (product.countInStock < item.qty) {
                throw new Error(`Insufficient stock for ${product.name}`);
            }

            // Calculate Auto-Discount Price
            // Use helper. Note: passed product needs _id for utility
            const productForCalc = { _id: productDoc.id, ...product };
            const { finalPrice, appliedPromo } = calculateProductPrice(productForCalc, activePromotions);

            calculatedItemsPrice += finalPrice * item.qty;

            dbOrderItems.push({
                product: item.product, // Keep product ID
                name: product.name,
                image: product.image,
                price: finalPrice,
                qty: item.qty,
                originalPrice: product.price,
                promoApplied: appliedPromo ? {
                    id: appliedPromo._id,
                    name: appliedPromo.name,
                    discount: (product.price - finalPrice).toFixed(2)
                } : null
            });

            // Deduct stock
            t.update(productRef, { countInStock: product.countInStock - item.qty });
        }

        // 4. Totals & Shipping
        const shippingPrice = calculatedItemsPrice > 500 ? 0 : 50;

        // 5. Apply Coupon Discount to Subtotal
        let couponDiscount = 0;
        if (couponData) {
            // Check Min Cart Value if exists
            if (couponData.minCartValue && calculatedItemsPrice < couponData.minCartValue) {
                throw new Error(`Coupon requires minimum cart total of ${couponData.minCartValue}`);
            }

            if (couponData.type === 'percentage') {
                couponDiscount = calculatedItemsPrice * (couponData.value / 100);
            } else {
                couponDiscount = couponData.value;
            }

            // Increment usage
            t.update(couponRef, { usedCount: (couponData.usedCount || 0) + 1 });
        }

        const taxableAmount = Math.max(0, calculatedItemsPrice - couponDiscount);
        const taxPrice = Number((0.18 * taxableAmount).toFixed(2));
        const totalPrice = taxableAmount + shippingPrice + taxPrice;

        const orderData = {
            orderItems: dbOrderItems,
            user: req.user.uid,
            shippingAddress,
            paymentMethod,
            itemsPrice: Number(calculatedItemsPrice.toFixed(2)),
            taxPrice,
            shippingPrice,
            couponDiscount: Number(couponDiscount.toFixed(2)),
            couponApplied: couponData ? { code: couponData.code, id: couponData._id } : null,
            totalPrice: Number(totalPrice.toFixed(2)),
            status: 'PLACED',
            isPaid: false,
            isDelivered: false,
            createdAt: new Date().toISOString()
        };

        const orderRef = db.collection('orders').doc();
        t.set(orderRef, orderData);

        // Return outside transaction
        req.createdOrderId = orderRef.id;
        req.createdOrderData = orderData;
    });

    res.status(201).json({ _id: req.createdOrderId, ...req.createdOrderData });
});

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = asyncHandler(async (req, res) => {
    const orderDoc = await db.collection('orders').doc(req.params.id).get();

    if (orderDoc.exists) {
        const order = orderDoc.data();

        // Populate user name/email if needed, or rely on stored data.
        // Assuming we need it:
        const userDoc = await db.collection('users').doc(order.user).get();
        const userData = userDoc.exists ? { name: userDoc.data().name, email: userDoc.data().email } : { name: 'Unknown', email: 'Unknown' };

        if (req.user.isAdmin || order.user === req.user.uid) {
            res.json({ _id: orderDoc.id, ...order, user: userData });
        } else {
            res.status(401);
            throw new Error('Not authorized to view this order');
        }
    } else {
        res.status(404);
        throw new Error('Order not found');
    }
});

// @desc    Update order to paid
// @route   PUT /api/orders/:id/pay
// @access  Private
const updateOrderToPaid = asyncHandler(async (req, res) => {
    const orderRef = db.collection('orders').doc(req.params.id);
    const orderDoc = await orderRef.get();

    if (orderDoc.exists) {
        const updates = {
            isPaid: true,
            paidAt: new Date().toISOString(),
            paymentResult: {
                id: req.body.id,
                status: req.body.status,
                update_time: req.body.update_time,
                email_address: req.body.email_address,
            },
            status: 'CONFIRMED'
        };
        await orderRef.update(updates);
        res.json({ _id: orderRef.id, ...orderDoc.data(), ...updates });
    } else {
        res.status(404);
        throw new Error('Order not found');
    }
});

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private/Admin
const getOrders = asyncHandler(async (req, res) => {
    const snapshot = await db.collection('orders').get();
    const orders = [];

    // We need to fetch user details for each order to mimic 'populate'
    // This is N+1, but fine for MVP. Optimization: Store user Name in Order doc.
    // Or use Promise.all

    for (const doc of snapshot.docs) {
        const order = doc.data();
        let user = { _id: order.user, name: 'Unknown' };

        // This is slow. Better to store name in order.
        // But let's do it right for now.
        const userDoc = await db.collection('users').doc(order.user).get();
        if (userDoc.exists) user = { _id: userDoc.id, ...userDoc.data() };

        orders.push({ _id: doc.id, ...order, user });
    }

    res.json(orders);
});

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = asyncHandler(async (req, res) => {
    const orderRef = db.collection('orders').doc(req.params.id);
    const orderDoc = await orderRef.get();

    if (orderDoc.exists) {
        const updates = { status: req.body.status };
        if (req.body.status === 'DELIVERED') {
            updates.isDelivered = true;
            updates.deliveredAt = new Date().toISOString();
        }
        await orderRef.update(updates);
        res.json({ _id: orderRef.id, ...orderDoc.data(), ...updates });
    } else {
        res.status(404);
        throw new Error('Order not found');
    }
});

// @desc    Get logged in user orders
// @route   GET /api/orders/myorders
// @access  Private
const getMyOrders = asyncHandler(async (req, res) => {
    const ordersRef = db.collection('orders');
    const snapshot = await ordersRef.where('user', '==', req.user.uid).get();
    const orders = snapshot.docs.map(doc => ({ _id: doc.id, ...doc.data() }));
    res.json(orders);
});

module.exports = {
    addOrderItems,
    getOrderById,
    updateOrderToPaid,
    getOrders,
    updateOrderStatus,
    getMyOrders,
};
