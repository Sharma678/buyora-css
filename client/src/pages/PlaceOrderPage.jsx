import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';

const PlaceOrderPage = () => {
    const navigate = useNavigate();
    const cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
    const shippingAddress = JSON.parse(localStorage.getItem('shippingAddress'));
    const paymentMethod = localStorage.getItem('paymentMethod');
    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    const [error, setError] = useState(null);

    // Calculate prices
    const addDecimals = (num) => {
        return (Math.round(num * 100) / 100).toFixed(2);
    };

    const itemsPrice = addDecimals(cartItems.reduce((acc, item) => acc + item.price * item.qty, 0));
    const shippingPrice = addDecimals(itemsPrice > 500 ? 0 : 50); // Free shipping over ₹500, else ₹50
    const taxPrice = addDecimals(Number((0.18 * itemsPrice).toFixed(2))); // 18% GST (common in India)
    const totalPrice = (Number(itemsPrice) + Number(shippingPrice) + Number(taxPrice)).toFixed(2);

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

            const { data } = await axios.post(
                '/api/orders',
                {
                    orderItems: cartItems,
                    shippingAddress,
                    paymentMethod,
                    itemsPrice,
                    shippingPrice,
                    taxPrice,
                    totalPrice,
                },
                config
            );

            // Clear cart
            localStorage.removeItem('cartItems');
            navigate(`/order/${data._id}`);
        } catch (err) {
            setError(err.response?.data?.message || err.message);
        }
    };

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
                        {cartItems.length === 0 ? <p>Cart is empty</p> : (
                            <div>
                                {cartItems.map((item, index) => (
                                    <div key={index} style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #eee', padding: '0.5rem 0' }}>
                                        <img src={item.image} alt={item.name} style={{ width: '50px', marginRight: '1rem' }} />
                                        <Link to={`/product/${item.product}`} style={{ flexGrow: 1 }}>{item.name}</Link>
                                        <div>{item.qty} x {formatPrice(item.price)} = {formatPrice(item.qty * item.price)}</div>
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
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontWeight: 'bold' }}>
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
