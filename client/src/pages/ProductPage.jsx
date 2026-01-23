import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';
import ProductCard from '../components/ProductCard';
import './ProductPage.css';

const ProductPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [qty, setQty] = useState(1);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [isWishlisted, setIsWishlisted] = useState(false);
    const [wishlistIds, setWishlistIds] = useState([]);
    const [activeImage, setActiveImage] = useState('');

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    // Check wishlist status
    useEffect(() => {
        if (!userInfo || !product) return;

        const checkWishlist = async () => {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                const { data } = await axios.get('/api/wishlist', config);
                // Standardize: array of IDs
                const ids = data.map(x => x.product);
                setWishlistIds(ids);

                // Set main product status
                setIsWishlisted(ids.includes(product._id));
            } catch (err) {
                console.error(err);
            }
        };
        checkWishlist();
    }, [product, userInfo]);

    const toggleWishlistHandler = async () => {
        if (!userInfo) {
            navigate('/login');
            return;
        }

        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            };

            if (isWishlisted) {
                await axios.delete(`/api/wishlist/${product._id}`, config);
                setIsWishlisted(false);
                setWishlistIds(prev => prev.filter(id => id !== product._id));
            } else {
                await axios.post('/api/wishlist', {
                    productId: product._id,
                    name: product.name,
                    price: product.price,
                    image: product.image
                }, config);
                setIsWishlisted(true);
                setWishlistIds(prev => [...prev, product._id]);
            }
        } catch (err) {
            alert(err.message);
        }
    };

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                const { data } = await axios.get(`/api/products/${id}`);
                setProduct(data);
                setActiveImage(data.image);
                setLoading(false);
            } catch (err) {
                setError(err.response?.data?.message || err.message);
                setLoading(false);
            }
        };

        fetchProduct();
    }, [id]);

    useEffect(() => {
        if (!product) return;

        const fetchRelated = async () => {
            try {
                // If product has category, use it to fetch related. 
                // Product category might be object or string based on backend population
                const categoryId = product.category?._id || product.category;

                let url = '/api/products?pageSize=5'; // Fetch 5 to ensure we have enough after filtering current
                if (categoryId) {
                    url += `&category=${categoryId}`;
                }

                const { data } = await axios.get(url);
                // Filter out current product
                const filtered = data.products.filter(p => p._id !== product._id).slice(0, 4);
                setRelatedProducts(filtered);
            } catch (err) {
                console.error("Failed to fetch related products", err);
            }
        };

        fetchRelated();
    }, [product]);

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
                const newQty = existItem.qty + qty;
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

    if (loading) return <div className="loading-container">Loading product details...</div>;
    if (error) return <div className="error-container">{error}</div>;

    return (
        <div className="product-page-container">
            <Link className="back-btn" to="/">
                ← Go Back
            </Link>

            <div className="product-detail-grid">
                {/* Left: Image Gallery */}
                <div className="product-image-wrapper">
                    <img
                        src={activeImage || product.image}
                        alt={product.name}
                        className="product-img"
                    />
                    {product.images && product.images.length > 1 && (
                        <div className="image-thumbnails" style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', overflowX: 'auto' }}>
                            {product.images.map((img, idx) => (
                                <img
                                    key={idx}
                                    src={img}
                                    alt=""
                                    onClick={() => setActiveImage(img)}
                                    style={{
                                        width: '60px',
                                        height: '60px',
                                        objectFit: 'cover',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        border: activeImage === img ? '2px solid #7c3aed' : '1px solid #e2e8f0',
                                        opacity: activeImage === img ? 1 : 0.7
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* Right: Info & Actions */}
                <div className="product-info">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <h1 className="product-title" style={{ marginBottom: 0 }}>{product.name}</h1>
                        <button
                            className="wishlist-btn-icon"
                            onClick={toggleWishlistHandler}
                            style={{
                                background: 'transparent',
                                border: '1px solid #e2e8f0',
                                borderRadius: '50%',
                                padding: '0.5rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: isWishlisted ? 'red' : '#64748b',
                                transition: 'all 0.2s'
                            }}
                            title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill={isWishlisted ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: '1.5rem', height: '1.5rem' }}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                            </svg>
                        </button>
                    </div>

                    <p className="product-price-large">{formatPrice(product.price)}</p>

                    <div className="product-description-label">Description</div>
                    <p className="product-description">{product.description}</p>

                    <div className="product-action-card">
                        <div className="action-row">
                            <span className="action-label">Price:</span>
                            <span className="action-value">{formatPrice(product.price)}</span>
                        </div>
                        <div className="action-row">
                            <span className="action-label">Status:</span>
                            <span className={`action-value ${product.countInStock > 0 ? 'status-in-stock' : 'status-out-stock'}`}>
                                {product.countInStock > 0 ? 'In Stock' : 'Out Of Stock'}
                            </span>
                        </div>

                        {product.countInStock > 0 && (
                            <div className="action-row">
                                <span className="action-label">Quantity:</span>
                                <div className="quantity-adjuster">
                                    <button
                                        className="qty-btn"
                                        onClick={() => setQty(Math.max(1, qty - 1))}
                                        disabled={qty <= 1}
                                    >
                                        −
                                    </button>
                                    <div className="qty-display">{qty}</div>
                                    <button
                                        className="qty-btn"
                                        onClick={() => setQty(Math.min(product.countInStock, qty + 1))}
                                        disabled={qty >= product.countInStock}
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        )}

                        <button
                            className="add-cart-btn"
                            disabled={product.countInStock === 0}
                            onClick={addToCartHandler}
                        >
                            {product.countInStock === 0 ? 'Out of Stock' : 'Add to Cart'}
                        </button>
                    </div>
                </div>
            </div>
            {/* Related Products Section */}
            {relatedProducts.length > 0 && (
                <div className="related-products-section">
                    <h2 className="related-title">Related Products</h2>
                    <div className="related-grid">
                        {relatedProducts.map((p) => (
                            <ProductCard
                                key={p._id}
                                product={p}
                                initialIsWishlisted={wishlistIds.includes(p._id)}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductPage;
