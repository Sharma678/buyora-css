import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';
import { calculateProductPrice } from '../utils/promotionUtils';
import './ProductCard.css';

const ProductCard = ({ product, initialIsWishlisted = false, activePromotions = null }) => {
    const navigate = useNavigate();
    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));
    const [isWishlisted, setIsWishlisted] = useState(initialIsWishlisted);
    const [promos, setPromos] = useState(activePromotions);

    useEffect(() => {
        setIsWishlisted(initialIsWishlisted);
    }, [initialIsWishlisted]);

    // Update promos if prop changes
    useEffect(() => {
        setPromos(activePromotions);
    }, [activePromotions]);

    // Fetch promos if not provided (fallback)
    useEffect(() => {
        if (activePromotions === null) {
            const fetchPromos = async () => {
                try {
                    const { data } = await axios.get('/api/promotions/active');
                    setPromos(data);
                } catch (err) {
                    console.error('Failed to fetch promotions for card', err);
                }
            };
            fetchPromos();
        }
    }, [activePromotions]);

    const discountInfo = promos ? calculateProductPrice(product, promos) : { finalPrice: product.price, appliedPromo: null };
    const hasDiscount = discountInfo.appliedPromo || discountInfo.finalPrice < product.price;

    const addToCartHandler = async (e) => {
        e.preventDefault(); // Prevent link navigation
        e.stopPropagation();

        if (userInfo) {
            try {
                const config = {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userInfo.token}`
                    }
                };
                await axios.post('/api/cart', { productId: product._id, qty: 1 }, config);
                navigate('/cart');
            } catch (err) {
                alert(err.response?.data?.message || 'Error adding to cart');
            }
        } else {
            // Guest Cart Logic (LocalStorage)
            const cartItems = JSON.parse(localStorage.getItem('cartItems')) || [];
            const existItem = cartItems.find((x) => x.product === product._id);

            const itemToAdd = {
                product: product._id,
                name: product.name,
                image: product.image,
                price: product.price, // Base price, cart recalculates
                qty: 1
            };

            if (existItem) {
                const updatedCart = cartItems.map((x) =>
                    x.product === existItem.product ? { ...x, qty: x.qty + 1 } : x
                );
                localStorage.setItem('cartItems', JSON.stringify(updatedCart));
            } else {
                cartItems.push(itemToAdd);
                localStorage.setItem('cartItems', JSON.stringify(cartItems));
            }
            navigate('/cart');
        }
    };

    const toggleWishlist = async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!userInfo) {
            navigate('/login');
            return;
        }

        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            };

            // Optimistic UI
            setIsWishlisted(!isWishlisted);

            await axios.post('/api/wishlist', {
                productId: product._id,
                name: product.name,
                price: product.price,
                image: product.image
            }, config);

        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="product-card">
            <div className="card-image-container">
                {/* Badge if Discounted */}
                {hasDiscount && (
                    <span style={{
                        position: 'absolute',
                        top: '10px',
                        left: '10px',
                        backgroundColor: '#ef4444',
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 'bold',
                        zIndex: 10
                    }}>
                        SALE
                    </span>
                )}

                {/* Wishlist Icon */}
                <button
                    className="wishlist-btn"
                    onClick={toggleWishlist}
                    title="Add to Wishlist"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill={isWishlisted ? "#ef4444" : "none"}
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke={isWishlisted ? "#ef4444" : "currentColor"}
                        style={{ width: '1.2rem', height: '1.2rem' }}
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                    </svg>
                </button>

                {/* Image */}
                <Link to={`/product/${product._id}`} style={{ display: 'contents' }}>
                    <img
                        src={product.image}
                        alt={product.name}
                        className="card-img"
                    />
                </Link>

                {/* Dynamic Dots */}
                {(product.images && product.images.length > 1) && (
                    <div className="card-dots">
                        {product.images.slice(0, 5).map((_, idx) => (
                            <span key={idx} className={`dot ${idx === 0 ? 'active' : ''}`}></span>
                        ))}
                    </div>
                )}
            </div>

            <div className="card-content">
                <div className="card-brand">{product.brand || 'Brand'}</div>
                <Link to={`/product/${product._id}`} style={{ textDecoration: 'none' }}>
                    <h3 className="card-title">{product.name}</h3>
                </Link>
                
                <div className="card-price">
                    {hasDiscount ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.9rem', fontWeight: 'normal' }}>
                                {formatPrice(product.price)}
                            </span>
                            <span style={{ color: '#ef4444', fontWeight: 'bold' }}>
                                {formatPrice(discountInfo.finalPrice)}
                            </span>
                        </div>
                    ) : (
                        formatPrice(product.price)
                    )}
                </div>

                <button className="btn-buy-now" onClick={addToCartHandler}>
                    Buy Now
                </button>
            </div>
        </div>
    );
};

export default ProductCard;
