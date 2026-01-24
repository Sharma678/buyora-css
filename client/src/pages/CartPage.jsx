import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice } from '../utils/formatters';
import { calculateProductPrice } from '../utils/promotionUtils';
import axios from 'axios';
import './CartPage.css';

const CartPage = () => {
    const navigate = useNavigate();
    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    // Promotion State
    const [activePromotions, setActivePromotions] = useState([]);
    const [couponCode, setCouponCode] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [couponError, setCouponError] = useState('');
    const [couponLoading, setCouponLoading] = useState(false);

    const fetchCartAndPromos = async () => {
        try {
            // 1. Fetch Cart
            let items = [];
            if (userInfo) {
                const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
                const { data } = await axios.get('/api/cart', config);
                items = data.items;
            } else {
                items = JSON.parse(localStorage.getItem('cartItems')) || [];
            }
            setCartItems(items);

            // 2. Fetch Active Promotions (Auto-apply)
            const { data: promoData } = await axios.get('/api/promotions/active');
            setActivePromotions(promoData);

            setLoading(false);
        } catch (err) {
            console.error(err);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCartAndPromos();
        const stored = JSON.parse(localStorage.getItem('appliedCoupon'));
        if (stored) {
            setAppliedCoupon(stored);
            setCouponCode(stored.code);
        }
    }, [userInfo]);

    const removeFromCartHandler = async (id) => {
        if (userInfo) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                await axios.delete(`/api/cart/${id}`, config);
                fetchCartAndPromos();
            } catch (err) {
                alert(err.response?.data?.message || err.message);
            }
        } else {
            const newItems = cartItems.filter(x => x.product !== id);
            setCartItems(newItems);
            localStorage.setItem('cartItems', JSON.stringify(newItems));
        }
    };

    const checkoutHandler = () => {
        // Validation: Limit 10 items per product
        const limitExceeded = cartItems.find(item => item.qty > 10);
        if (limitExceeded) {
            alert(`Quantity limit exceeded for ${limitExceeded.name}. Maximum 10 items allowed per product.`);
            return;
        }

        // Validation: Check Stock Availability
        const stockExceeded = cartItems.find(item => item.countInStock !== undefined && item.qty > item.countInStock);
        if (stockExceeded) {
            alert(`Insufficient stock for ${stockExceeded.name}. Only ${stockExceeded.countInStock} units available.`);
            return;
        }

        const userInfo = JSON.parse(localStorage.getItem('userInfo'));
        if (userInfo) {
            navigate('/shipping'); // Need to create this
        } else {
            navigate('/login?redirect=shipping');
        }
    };

    const updateQty = async (id, qty) => {
        if (userInfo) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                await axios.put(`/api/cart/${id}`, { qty }, config);
                fetchCartAndPromos();
            } catch (err) {
                alert(err.response?.data?.message || err.message);
            }
        } else {
            const item = cartItems.find(x => x.product === id);
            if (item) {
                const newItems = cartItems.map(x => x.product === id ? { ...x, qty: Number(qty) } : x);
                setCartItems(newItems);
                localStorage.setItem('cartItems', JSON.stringify(newItems));
            }
        }
    };

    const applyCouponHandler = async () => {
        if (!couponCode.trim()) return;
        setCouponLoading(true);
        setCouponError('');
        try {
            // Calculate current subtotal to send to backend for validation
            const currentCalculatedItems = cartItems.map(item => {
                const mockProduct = { _id: item.product, price: item.price, category: item.category };
                const discountInfo = calculateProductPrice(mockProduct, activePromotions);
                return { ...item, ...discountInfo };
            });
            const currentSubtotal = currentCalculatedItems.reduce((acc, item) => acc + item.qty * item.finalPrice, 0);

            const { data } = await axios.post('/api/promotions/validate', {
                code: couponCode,
                cartTotal: currentSubtotal,
                cartItems: currentCalculatedItems
            });
            setAppliedCoupon(data);
            localStorage.setItem('appliedCoupon', JSON.stringify(data));
            setCouponLoading(false);
        } catch (err) {
            setCouponError(err.response?.data?.message || 'Invalid coupon');
            setAppliedCoupon(null);
            localStorage.removeItem('appliedCoupon');
            setCouponLoading(false);
        }
    };

    const removeCouponHandler = () => {
        setAppliedCoupon(null);
        setCouponCode('');
        setCouponError('');
        localStorage.removeItem('appliedCoupon');
    };

    // Calculation Engine
    const calculatedItems = cartItems.map(item => {
        // Construct minimal product object for utility
        const mockProduct = { _id: item.product, price: item.price, category: item.category }; // category might be undefined
        const discountInfo = calculateProductPrice(mockProduct, activePromotions);
        return { ...item, ...discountInfo };
    });

    const subtotal = calculatedItems.reduce((acc, item) => acc + item.qty * item.finalPrice, 0);
    const originalSubtotal = calculatedItems.reduce((acc, item) => acc + item.qty * (item.price || item.finalPrice), 0);
    const autoDiscountTotal = originalSubtotal - subtotal;

    let couponDiscount = 0;
    if (appliedCoupon) {
        if (appliedCoupon.type === 'percentage') {
            couponDiscount = subtotal * (appliedCoupon.value / 100);
        } else {
            couponDiscount = appliedCoupon.value;
        }
    }

    const finalTotal = Math.max(0, subtotal - couponDiscount);

    if (loading) return <div className="loading-cart">Loading Cart...</div>;

    return (
        <div className="cart-page-container">
            <h1 className="cart-title">Shopping Cart</h1>
            {cartItems.length === 0 ? (
                <div className="empty-cart-container">
                    <p className="empty-cart-text">Your cart is currently empty.</p>
                    <Link to="/" className="continue-shopping-btn">Continue Shopping</Link>
                </div>
            ) : (
                <div className="cart-layout">
                    {/* Cart Items List */}
                    <div className="cart-items-container">
                        {calculatedItems.map(item => (
                            <div key={item.product} className="cart-item-card">
                                {/* Image */}
                                <img src={item.image} alt={item.name} className="cart-item-img" />

                                {/* Details: Title & Badge */}
                                <div className="cart-item-details">
                                    <Link to={`/product/${item.product}`} className="cart-item-title">
                                        {item.name}
                                    </Link>
                                    {item.appliedPromo && (
                                        <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: '600', backgroundColor: '#dcfce7', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', marginTop: '0.25rem' }}>
                                            {item.appliedPromo.name}
                                        </span>
                                    )}
                                </div>

                                {/* Price */}
                                <div className="cart-item-price">
                                    {item.appliedPromo ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                            <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.9rem' }}>
                                                {formatPrice(item.price)}
                                            </span>
                                            <span style={{ color: '#ef4444', fontWeight: 'bold' }}>
                                                {formatPrice(item.finalPrice)}
                                            </span>
                                        </div>
                                    ) : (
                                        formatPrice(item.price)
                                    )}
                                </div>

                                {/* Quantity + Delete Controls */}
                                <div className="cart-controls-wrapper">
                                    <div className="quantity-adjuster">
                                        <button
                                            className="qty-btn"
                                            onClick={() => updateQty(item.product, Math.max(1, Number(item.qty) - 1))}
                                            disabled={item.qty <= 1}
                                            aria-label="Decrease quantity"
                                        >
                                            −
                                        </button>
                                        <div className="qty-display">{item.qty}</div>
                                        <button
                                            className="qty-btn"
                                            onClick={() => {
                                                const newQty = Number(item.qty) + 1;
                                                if (newQty > 10) {
                                                    alert("Limit exceeded: You can only buy up to 10 units of this product.");
                                                    return;
                                                }
                                                if (item.countInStock && newQty > item.countInStock) {
                                                    alert(`Sorry, only ${item.countInStock} items in stock`);
                                                    return;
                                                }
                                                updateQty(item.product, newQty);
                                            }}
                                            disabled={item.countInStock && item.qty >= item.countInStock}
                                            aria-label="Increase quantity"
                                        >
                                            +
                                        </button>
                                    </div>

                                    <button
                                        className="delete-icon-btn"
                                        onClick={() => removeFromCartHandler(item.product)}
                                        aria-label="Remove item"
                                        title="Remove item"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Summary Sidebar */}
                    <div className="cart-summary-card">
                        <div className="summary-title">Order Summary</div>

                        <div className="summary-row">
                            <span>Items ({calculatedItems.reduce((acc, item) => acc + item.qty, 0)})</span>
                            <span>{formatPrice(originalSubtotal)}</span>
                        </div>

                        {autoDiscountTotal > 0 && (
                            <div className="summary-row" style={{ color: '#16a34a' }}>
                                <span>Product Discounts</span>
                                <span>- {formatPrice(autoDiscountTotal)}</span>
                            </div>
                        )}

                        {/* Coupon Section */}
                        <div className="coupon-section" style={{ margin: '1rem 0', padding: '1rem 0', borderTop: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9' }}>
                            {!appliedCoupon ? (
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <input
                                        type="text"
                                        placeholder="Promo Code"
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                        style={{ flex: 1, padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '0.375rem' }}
                                    />
                                    <button onClick={applyCouponHandler} disabled={couponLoading} style={{ padding: '0.5rem 1rem', background: '#0f172a', color: 'white', border: 'none', borderRadius: '0.375rem', cursor: 'pointer' }}>
                                        {couponLoading ? '...' : 'Apply'}
                                    </button>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#dcfce7', padding: '0.5rem', borderRadius: '0.375rem', color: '#166534' }}>
                                    <span style={{ fontWeight: '600' }}>Code: {appliedCoupon.code}</span>
                                    <button onClick={removeCouponHandler} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
                                </div>
                            )}
                            {couponError && <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.5rem' }}>{couponError}</div>}
                        </div>

                        {appliedCoupon && (
                            <div className="summary-row" style={{ color: '#16a34a' }}>
                                <span>Coupon ({appliedCoupon.code})</span>
                                <span>- {formatPrice(couponDiscount)}</span>
                            </div>
                        )}

                        <div className="summary-total">
                            <span>Total</span>
                            <span>{formatPrice(finalTotal)}</span>
                        </div>

                        <button
                            className="checkout-btn"
                            disabled={cartItems.length === 0}
                            onClick={checkoutHandler}
                        >
                            Proceed to Checkout
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CartPage;
