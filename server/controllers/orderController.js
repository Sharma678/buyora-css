const asyncHandler = require('express-async-handler');
const { db } = require('../config/firebase');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const addOrderItems = asyncHandler(async (req, res) => {
    const {
        orderItems,
        shippingAddress,
        paymentMethod,
    } = req.body;

    if (orderItems && orderItems.length === 0) {
        res.status(400);
        throw new Error('No order items');
    }

    // Transaction for stock deduction and order creation
    await db.runTransaction(async (t) => {
        let calculatedItemsPrice = 0;
        const dbOrderItems = [];

        for (const item of orderItems) {
            const productRef = db.collection('products').doc(item.product);
            const productDoc = await t.get(productRef);

            if (!productDoc.exists) {
                throw new Error(`Product not found: ${item.name}`);
            }

            const product = productDoc.data();

            if (product.countInStock < item.qty) {
                throw new Error(`Insufficient stock for ${item.name}`);
            }

            calculatedItemsPrice += product.price * item.qty;
            dbOrderItems.push({
                ...item,
                price: product.price,
                image: product.image,
                name: product.name
            });

            // Deduct stock
            t.update(productRef, { countInStock: product.countInStock - item.qty });
        }

        const shippingPrice = calculatedItemsPrice > 500 ? 0 : 50;
        const taxPrice = Number((0.18 * calculatedItemsPrice).toFixed(2));
        const totalPrice = calculatedItemsPrice + shippingPrice + taxPrice;

        const orderData = {
            orderItems: dbOrderItems,
            user: req.user.uid,
            shippingAddress,
            paymentMethod,
            itemsPrice: Number(calculatedItemsPrice.toFixed(2)),
            taxPrice,
            shippingPrice,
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
