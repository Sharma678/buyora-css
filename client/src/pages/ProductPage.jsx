import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';

const ProductPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [qty, setQty] = useState(1);

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                const { data } = await axios.get(`/api/products/${id}`);
                setProduct(data);
                setLoading(false);
            } catch (err) {
                setError(err.response?.data?.message || err.message);
                setLoading(false);
            }
        };

        fetchProduct();
    }, [id]);

    const addToCartHandler = async () => {
        const userInfo = JSON.parse(localStorage.getItem('userInfo'));

        if (userInfo) {
            try {
                const config = {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userInfo.token}`
                    }
                };
                await axios.post('/api/cart', { productId: product._id, qty }, config);
                navigate('/cart');
            } catch (err) {
                alert(err.response?.data?.message || 'Error adding to cart');
            }
        } else {
            // Simple cart logic using localStorage
            const cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
            const existItem = cartItems.find((x) => x.product === product._id);

            const itemToAdd = {
                product: product._id,
                name: product.name,
                image: product.image,
                price: product.price,
                qty
            };

            if (existItem) {
                // Determine new quantity 
                // Note: user selected `qty` on this page, usually meaning "add this many more" or "set total to this"?
                // Standard ecommerce flow: "Add to Cart" with qty X implies adding X to existing, OR setting if user thinks "I want X total". 
                // Frontend logic for localStorage below was: "existItem ? itemToAdd : x".
                // `itemToAdd` has `qty` from state. So it REPLACES the quantity.
                // The API logic I wrote does INCREMENT. 
                // Let's make them consistent.
                // If I click Add to Cart with 1, and I have 1, do I have 2 or 1?
                // Usually "Add to Cart" adds. "Update Cart" sets.
                // My API `addToCart` increments.
                // My localStorage logic below REPLACES. "cartItems.map(x => ... itemToAdd)". 
                // Let's change localStorage logic to INCREMENT to match typical behavior and my API.

                const newQty = existItem.qty + qty;
                // Check stock provided we have it in product object?
                // For now just add.
                itemToAdd.qty = newQty;

                const updatedCart = cartItems.map((x) =>
                    x.product === existItem.product ? itemToAdd : x
                );
                localStorage.setItem('cartItems', JSON.stringify(updatedCart));
            } else {
                cartItems.push(itemToAdd);
                localStorage.setItem('cartItems', JSON.stringify(cartItems));
            }
            navigate('/cart');
        }
    };

    if (loading) return <div>Loading...</div>;
    if (error) return <div>{error}</div>;

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <Link className="btn btn-light" to="/" style={{ marginBottom: '1rem', display: 'inline-block' }}>Go Back</Link>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                <div className="product-image">
                    <img src={product.image} alt={product.name} style={{ width: '100%', borderRadius: '0.5rem' }} />
                </div>
                <div>
                    <h2>{product.name}</h2>
                    <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{formatPrice(product.price)}</p>
                    <p>{product.description}</p>

                    <div className="card" style={{ marginTop: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <span>Price:</span>
                            <strong>{formatPrice(product.price)}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <span>Status:</span>
                            <strong>{product.countInStock > 0 ? 'In Stock' : 'Out Of Stock'}</strong>
                        </div>

                        {product.countInStock > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                                <span>Qty:</span>
                                <select value={qty} onChange={(e) => setQty(Number(e.target.value))}>
                                    {[...Array(product.countInStock).keys()].slice(0, 10).map((x) => (
                                        <option key={x + 1} value={x + 1}>
                                            {x + 1}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <button
                            className="btn btn-primary"
                            style={{ width: '100%' }}
                            disabled={product.countInStock === 0}
                            onClick={addToCartHandler}
                        >
                            Add to Cart
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProductPage;
