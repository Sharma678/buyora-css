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

    const addToCartHandler = () => {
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
            const updatedCart = cartItems.map((x) =>
                x.product === existItem.product ? itemToAdd : x
            );
            localStorage.setItem('cartItems', JSON.stringify(updatedCart));
        } else {
            cartItems.push(itemToAdd);
            localStorage.setItem('cartItems', JSON.stringify(cartItems));
        }

        navigate('/cart');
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
