import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice } from '../utils/formatters';

const CartPage = () => {
    const navigate = useNavigate();
    const [cartItems, setCartItems] = useState([]);

    useEffect(() => {
        const items = JSON.parse(localStorage.getItem('cartItems')) || [];
        setCartItems(items);
    }, []);

    const removeFromCartHandler = (id) => {
        const newItems = cartItems.filter(x => x.product !== id);
        setCartItems(newItems);
        localStorage.setItem('cartItems', JSON.stringify(newItems));
    };

    const checkoutHandler = () => {
        const userInfo = JSON.parse(localStorage.getItem('userInfo'));
        if (userInfo) {
            navigate('/shipping'); // Need to create this
        } else {
            navigate('/login?redirect=shipping');
        }
    };

    const updateQty = (id, qty) => {
        const item = cartItems.find(x => x.product === id);
        if (item) {
            const newItems = cartItems.map(x => x.product === id ? { ...x, qty: Number(qty) } : x);
            setCartItems(newItems);
            localStorage.setItem('cartItems', JSON.stringify(newItems));
        }
    };

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <h1>Shopping Cart</h1>
            {cartItems.length === 0 ? (
                <div>
                    Your cart is empty <Link to="/">Go Back</Link>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '2rem' }}>
                    <div>
                        {cartItems.map(item => (
                            <div key={item.product} className="card" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center' }}>
                                <img src={item.image} alt={item.name} style={{ width: '100px', borderRadius: '0.25rem', marginRight: '1rem' }} />
                                <div style={{ flexGrow: 1 }}>
                                    <Link to={`/product/${item.product}`} style={{ fontWeight: 'bold' }}>{item.name}</Link>
                                </div>
                                <div style={{ margin: '0 1rem' }}>{formatPrice(item.price)}</div>
                                <div style={{ margin: '0 1rem' }}>
                                    <select value={item.qty} onChange={(e) => updateQty(item.product, e.target.value)}>
                                        {[...Array(10).keys()].map(x => ( // Simplification: assume max 10 for now w/o re-fetching stock
                                            <option key={x + 1} value={x + 1}>{x + 1}</option>
                                        ))}
                                    </select>
                                </div>
                                <button className="btn" style={{ color: 'red' }} onClick={() => removeFromCartHandler(item.product)}>
                                    <i className="fas fa-trash"></i> Delete
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className="card">
                        <h2>Subtotal ({cartItems.reduce((acc, item) => acc + item.qty, 0)}) items</h2>
                        <div style={{ fontSize: '1.5rem', margin: '1rem 0' }}>
                            {formatPrice(cartItems.reduce((acc, item) => acc + item.qty * item.price, 0))}
                        </div>
                        <button
                            className="btn btn-primary"
                            style={{ width: '100%' }}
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
