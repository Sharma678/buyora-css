import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';
import { calculateProductPrice } from '../utils/promotionUtils';

const PlaceOrderPage = () => {
    const navigate = useNavigate();
    const [cartItems] = useState(JSON.parse(localStorage.getItem('cartItems')) || []);
    const [shippingAddress] = useState(JSON.parse(localStorage.getItem('shippingAddress')));
    const [paymentMethod] = useState(localStorage.getItem('paymentMethod'));
    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    const [activePromotions, setActivePromotions] = useState([]);
    const [appliedCoupon] = useState(JSON.parse(localStorage.getItem('appliedCoupon')));
    const [calculatedValues, setCalculatedValues] = useState({
        itemsPrice: 0,
        shippingPrice: 0,
        taxPrice: 0,
        totalPrice: 0,
        couponDiscount: 0,
        finalOrderItems: []
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch Promotions
    useEffect(() => {
        const fetchPromos = async () => {
            try {
                const { data } = await axios.get('/api/promotions/active');
                setActivePromotions(data);
                setLoading(false);
            } catch (e) {
                console.error(e);
                setLoading(false);
            }
        };
        fetchPromos();
    }, []);

    // Calculate Prices
    useEffect(() => {
        if (loading) return;

        const addDecimals = (num) => (Math.round(num * 100) / 100).toFixed(2);

        // 1. Calculate per-item price (Auto-Discounts)
        const finalOrderItems = cartItems.map(item => {
            // Need minimal product obj for utility
            const mockProduct = { _id: item.product, price: item.price, category: item.category };
            const discountInfo = calculateProductPrice(mockProduct, activePromotions);
            return {
                ...item,
                price: discountInfo.finalPrice, // Override price with discounted
                originalPrice: item.price,
                promoApplied: discountInfo.appliedPromo // Optional: track this?
            };
        });

        // 2. Subtotal
        const itemsPriceNum = finalOrderItems.reduce((acc, item) => acc + item.price * item.qty, 0);

        // 3. Shipping
        const shippingPriceNum = itemsPriceNum > 500 ? 0 : 50;

        // 4. Coupon
        let couponDiscountNum = 0;
        if (appliedCoupon) {
            if (appliedCoupon.type === 'percentage') {
                couponDiscountNum = itemsPriceNum * (appliedCoupon.value / 100);
            } else {
                couponDiscountNum = appliedCoupon.value;
            }
        }

        // 5. Tax (on specific logic? usually on post-discount subtotal)
        // Let's apply tax on (Items - Coupon).
        const taxableAmount = Math.max(0, itemsPriceNum - couponDiscountNum);
        const taxPriceNum = taxableAmount * 0.18;

        const totalNum = taxableAmount + shippingPriceNum + taxPriceNum;

        setCalculatedValues({
            itemsPrice: addDecimals(itemsPriceNum),
            shippingPrice: addDecimals(shippingPriceNum),
            taxPrice: addDecimals(taxPriceNum),
            couponDiscount: addDecimals(couponDiscountNum),
            totalPrice: addDecimals(totalNum),
            finalOrderItems
        });

    }, [cartItems, activePromotions, appliedCoupon, loading]);


    useEffect(() => {
        if (!userInfo) {
            navigate('/login');
        } else if (!shippingAddress) {
            navigate('/shipping');
        } else if (!paymentMethod) {
            navigate('/payment');
        }
    }, [userInfo, shippingAddress, paymentMethod, navigate]);

    const placeOrderHandler = async () => {
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const { itemsPrice, shippingPrice, taxPrice, totalPrice, finalOrderItems } = calculatedValues;

            const payload = {
                orderItems: finalOrderItems,
                shippingAddress,
                paymentMethod,
                itemsPrice,
                shippingPrice,
                taxPrice,
                totalPrice,
            };

            if (appliedCoupon) {
                payload.couponCode = appliedCoupon.code;
            }

            const { data } = await axios.post(
                '/api/orders',
                payload,
                config
            );

            // Clear cart & coupon
            localStorage.removeItem('cartItems');
            localStorage.removeItem('appliedCoupon');
            navigate(`/order/${data._id}`);
        } catch (err) {
            setError(err.response?.data?.message || err.message);
        }
    };

    if (loading) return <div style={{ padding: '2rem' }}>Calculating prices...</div>;

    const { itemsPrice, shippingPrice, taxPrice, totalPrice, couponDiscount, finalOrderItems } = calculatedValues;

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <h1>Place Order</h1>
            <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '2rem' }}>
                <div>
                    <div className="card" style={{ marginBottom: '1rem' }}>
                        <h2>Shipping</h2>
                        <p>
                            <strong>Address: </strong>
                            {shippingAddress?.address}, {shippingAddress?.city}{' '}
                            {shippingAddress?.postalCode}, {shippingAddress?.country}
                        </p>
                    </div>
                    <div className="card" style={{ marginBottom: '1rem' }}>
                        <h2>Payment Method</h2>
                        <p>
                            <strong>Method: </strong>
                            {paymentMethod}
                        </p>
                    </div>
                    <div className="card" style={{ marginBottom: '1rem' }}>
                        <h2>Order Items</h2>
                        {finalOrderItems.length === 0 ? <p>Cart is empty</p> : (
                            <div>
                                {finalOrderItems.map((item, index) => (
                                    <div key={index} style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #eee', padding: '0.5rem 0' }}>
                                        <img src={item.image} alt={item.name} style={{ width: '50px', marginRight: '1rem' }} />
                                        <Link to={`/product/${item.product}`} style={{ flexGrow: 1, textDecoration: 'none', color: '#333', fontWeight: '500' }}>
                                            {item.name}
                                            {item.promoApplied && <span style={{ color: '#16a34a', fontSize: '0.8em', marginLeft: '0.5rem', fontWeight: '600' }}>({item.promoApplied.name})</span>}
                                        </Link>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontWeight: '600' }}>{item.qty} x {formatPrice(item.price)} = {formatPrice(item.qty * item.price)}</div>
                                            {item.originalPrice !== item.price && <div style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.8em' }}>was {formatPrice(item.originalPrice)}</div>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                <div>
                    <div className="card">
                        <h2>Order Summary</h2>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span>Items</span>
                            <span>{formatPrice(itemsPrice)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span>Shipping</span>
                            <span>{formatPrice(shippingPrice)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span>Tax (GST)</span>
                            <span>{formatPrice(taxPrice)}</span>
                        </div>

                        {Number(couponDiscount) > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: '#16a34a', fontWeight: '600' }}>
                                <span>Coupon Discount</span>
                                <span>- {formatPrice(couponDiscount)}</span>
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontWeight: 'bold', borderTop: '1px solid #eee', paddingTop: '0.5rem', fontSize: '1.2rem' }}>
                            <span>Total</span>
                            <span>{formatPrice(totalPrice)}</span>
                        </div>
                        {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}
                        <button
                            className="btn btn-primary"
                            style={{ width: '100%' }}
                            disabled={cartItems.length === 0}
                            onClick={placeOrderHandler}
                        >
                            Place Order
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PlaceOrderPage;
