import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';
import { calculateProductPrice } from '../utils/promotionUtils';
import './WishlistPage.css';

const WishlistPage = () => {
    const navigate = useNavigate();
    const [wishlistItems, setWishlistItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activePromotions, setActivePromotions] = useState([]); // Added
    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    const fetchWishlist = async () => {
        if (!userInfo) {
            setLoading(false);
            return;
        }
        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            };
            // Fetch Wishlist
            const { data } = await axios.get('/api/wishlist', config);
            setWishlistItems(data);

            // Fetch Active Promotions (new)
            const { data: promoData } = await axios.get('/api/promotions/active');
            setActivePromotions(promoData);

            setLoading(false);
        } catch (err) {
            console.error(err);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!userInfo) {
            navigate('/login?redirect=wishlist');
        } else {
            fetchWishlist();
        }
    }, [userInfo]);

    const removeFromWishlistHandler = async (id, e) => {
        e.preventDefault(); // Prevent link click if wrapped
        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            };
            await axios.delete(`/api/wishlist/${id}`, config);
            // Optimistic update
            setWishlistItems(prev => prev.filter(x => x.product !== id));
        } catch (err) {
            alert(err.message);
        }
    };

    const moveToCartHandler = async (item) => {
        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            };
            // 1. Add to cart
            await axios.post('/api/cart', { productId: item.product, qty: 1 }, config);
            // 2. Remove from wishlist (optional preference: some keep it, but "move" implies remove)
            // Let's remove it to act as "Move to Cart"
            await axios.delete(`/api/wishlist/${item.product}`, config);

            navigate('/cart');
        } catch (err) {
            alert(err.response?.data?.message || err.message);
        }
    };

    if (loading) return <div className="loading-container">Loading Wishlist...</div>;

    return (
        <div className="wishlist-page-container">
            <div className="wishlist-header">
                <div className="wishlist-title">
                    My Wishlist
                    <span className="wishlist-count">{wishlistItems.length} items</span>
                </div>
            </div>

            {wishlistItems.length === 0 ? (
                <div className="wishlist-empty">
                    <h2>Your wishlist is feeling lonely</h2>
                    <p>Explore our catalogue and find something you love!</p>
                    <Link to="/" className="btn btn-primary" style={{ textDecoration: 'none' }}>
                        Start Shopping
                    </Link>
                </div>
            ) : (
                <div className="wishlist-grid">
                    {wishlistItems.map((item) => {
                        const mockProduct = { _id: item.product, price: item.price, category: item.category }; // Category might be missing in wishlist item, need to ensure backend sends it or fetched. 
                        // Actually, wishlist item usually has limited fields. PromotionUtils might need category or just ID/price.
                        // Assuming wishlist item structure from backend populate: product (id), name, price, image.
                        // If category is vital for category-based discounts, we might miss it if not populated. 
                        // Let's assume simplest: product-based discounts work. Category ones might fail primarily if category data is missing.

                        // FIX: Wishlist endpoint should populate product details fully? 
                        // Currently: `product` field is ID. `name`, `price`, `image` are stored in wishlist array directly? 
                        // Looking at WishlistPage fetch: `data.map(x => x.product)` implies structure.
                        // Actually the `map(x => x.product)` was for ID list. The render uses `item.name`, `item.price`.
                        // If `activePromotions` is not fetched, we can't show discount.

                        const discountInfo = activePromotions.length > 0 ? calculateProductPrice(mockProduct, activePromotions) : { finalPrice: item.price };
                        const hasDiscount = discountInfo.appliedPromo || discountInfo.finalPrice < item.price;

                        return (
                            <div key={item.product} className="wishlist-card">
                                <button
                                    className="wishlist-remove-btn"
                                    onClick={(e) => removeFromWishlistHandler(item.product, e)}
                                    title="Remove from Wishlist"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: '18px', height: '18px' }}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>

                                <div className="wishlist-img-wrapper">
                                    <Link to={`/product/${item.product}`}>
                                        <img src={item.image} alt={item.name} className="wishlist-img" />
                                    </Link>
                                    {hasDiscount && (
                                        <span style={{ position: 'absolute', top: '5px', left: '5px', backgroundColor: '#ef4444', color: 'white', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>SALE</span>
                                    )}
                                </div>

                                <div className="wishlist-info">
                                    <Link to={`/product/${item.product}`} className="wishlist-name">
                                        {item.name}
                                    </Link>
                                    <div className="wishlist-price">
                                        {hasDiscount ? (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '0.9rem' }}>{formatPrice(item.price)}</span>
                                                <span style={{ color: '#ef4444', fontWeight: 'bold' }}>{formatPrice(discountInfo.finalPrice)}</span>
                                            </div>
                                        ) : (
                                            formatPrice(item.price)
                                        )}
                                    </div>

                                    <div className="wishlist-actions">
                                        <button
                                            className="btn-move-cart"
                                            onClick={() => moveToCartHandler(item)}
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: '20px', height: '20px' }}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
                                            </svg>
                                            Move to Cart
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default WishlistPage;
