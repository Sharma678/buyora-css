import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice } from '../utils/formatters';
import axios from 'axios';
import './CartPage.css';

const CartPage = () => {
    const navigate = useNavigate();
    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    const fetchCart = async () => {
        if (userInfo) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                const { data } = await axios.get('/api/cart', config);
                setCartItems(data.items);
                setLoading(false);
            } catch (err) {
                console.error(err);
                setLoading(false);
            }
        } else {
            const items = JSON.parse(localStorage.getItem('cartItems')) || [];
            setCartItems(items);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCart();
    }, [userInfo]);

    const removeFromCartHandler = async (id) => {
        if (userInfo) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                await axios.delete(`/api/cart/${id}`, config);
                fetchCart();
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
                fetchCart();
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
                        {cartItems.map(item => (
                            <div key={item.product} className="cart-item-card">
                                {/* Image */}
                                <img src={item.image} alt={item.name} className="cart-item-img" />

                                {/* Details: Title */}
                                <div className="cart-item-details">
                                    <Link to={`/product/${item.product}`} className="cart-item-title">
                                        {item.name}
                                    </Link>
                                    {/* Mobile Price View could go here if needed, but handled globally via Grid now */}
                                </div>

                                {/* Price */}
                                <div className="cart-item-price">
                                    {formatPrice(item.price)}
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
                                        {/* Trash Icon SVG */}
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
                            <span>Items ({cartItems.reduce((acc, item) => acc + item.qty, 0)})</span>
                            <span>{formatPrice(cartItems.reduce((acc, item) => acc + item.qty * item.price, 0))}</span>
                        </div>

                        <div className="summary-total">
                            <span>Subtotal</span>
                            <span>{formatPrice(cartItems.reduce((acc, item) => acc + item.qty * item.price, 0))}</span>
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
