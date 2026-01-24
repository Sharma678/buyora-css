import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { formatPrice } from '../utils/formatters';
import './HomePage.css';
import ProductCard from '../components/ProductCard';

const HomePage = () => {
    const [sections, setSections] = useState([]);
    const [banners, setBanners] = useState([]);
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [wishlistIds, setWishlistIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Parallel fetch for initial data
                const [sectionsRes, bannersRes, categoriesRes, productsRes] = await Promise.all([
                    axios.get('/api/content/sections'),
                    axios.get('/api/banners'), // Fetches all active banners
                    axios.get('/api/categories'),
                    axios.get('/api/products?pageSize=12') // Default fetch for grids
                ]);

                // Filter only active sections
                const activeSections = sectionsRes.data.filter(sec => sec.isActive);
                activeSections.sort((a, b) => a.order - b.order); // Ensure order

                setSections(activeSections);
                setBanners(bannersRes.data);
                setCategories(categoriesRes.data);
                setProducts(productsRes.data.products);

                if (userInfo) {
                    const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
                    const { data: wishlistData } = await axios.get('/api/wishlist', config);
                    setWishlistIds(wishlistData.map(item => item.product));
                }

                setLoading(false);
            } catch (err) {
                console.error(err);
                // Non-critical error handling - partially load if possible?
                // For now, just show error
                setError('Failed to load home page content.');
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const renderSection = (section) => {
        switch (section.type) {
            case 'hero_slider':
            case 'banner_hero':
                const heroBanners = banners.filter(b => b.type === 'hero');
                if (heroBanners.length === 0) return null;
                // Currently just showing the highest priority one as per "Banner Manager" logic
                // If we want a slider, we'd map them here. For MVP, show top priority.
                const hero = heroBanners[0];
                return (
                    <div key={section._id} className="hero-wrapper">
                        <img src={hero.imageDesktop} alt={hero.title} className="hero-img" />
                        <div className="hero-content">
                            <h1 className="hero-title">{hero.title}</h1>
                            {hero.buttonText && (
                                <Link to={hero.redirectUrl || '/search'} className="hero-btn">
                                    {hero.buttonText}
                                </Link>
                            )}
                        </div>
                    </div>
                );

            case 'category_grid':
            case 'category_showcase':
                const source = section.content.source || 'auto';
                let displayCats = [];
                if (source === 'manual' && section.content.categoryIds) {
                    displayCats = categories.filter(c => section.content.categoryIds.includes(c._id));
                } else {
                    displayCats = categories.slice(0, 6); // Default top 6
                }
                if (displayCats.length === 0) return null;

                return (
                    <div key={section._id} className="category-showcase">
                        {section.title && (
                            <div className="section-header">
                                <h2 className="section-title">{section.title}</h2>
                            </div>
                        )}
                        <div className="category-grid">
                            {displayCats.map(cat => (
                                <Link key={cat._id} to={`/search?category=${encodeURIComponent(cat.name)}`} className="category-card">
                                    {cat.image ? (
                                        <div className="category-image-wrapper" style={{ marginBottom: '0.75rem', width: '60px', height: '60px', borderRadius: '50%', overflow: 'hidden' }}>
                                            <img src={cat.image} alt={cat.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        </div>
                                    ) : null}
                                    <span className="category-name">{cat.name}</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                );

            case 'banner_promo':
            case 'promotional_banner':
                const promoBanners = banners.filter(b => b.type === 'promotional');
                if (promoBanners.length === 0) return null;
                return (
                    <div key={section._id} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                        {promoBanners.map(promo => (
                            <Link key={promo._id} to={promo.redirectUrl || '/search'} className="promo-banner" style={{ display: 'block' }}>
                                <img src={promo.imageDesktop} alt={promo.title} className="promo-img" />
                            </Link>
                        ))}
                    </div>
                );

            case 'banner_offer':
            case 'offer_strip':
                const offerBanners = banners.filter(b => b.type === 'offer');
                if (offerBanners.length === 0) return null;
                // Typically offer strip is just valid text or a small banner
                // If using image:
                return (
                    <div key={section._id}>
                        {offerBanners.map(offer => (
                            <Link key={offer._id} to={offer.redirectUrl || '/search'} className="offer-strip">
                                <span>{offer.title}</span> <i className="fas fa-arrow-right"></i>
                            </Link>
                        ))}
                    </div>
                );

            case 'product_grid':
            case 'product_carousel':
                // For now using default products list. Real implementation would fetch based on 'sort' in content.
                const limit = section.content.limit || 8;
                const sortedProducts = [...products];
                // Client-side sort for MVP
                if (section.content.sort === 'price_asc') sortedProducts.sort((a, b) => a.price - b.price);
                if (section.content.sort === 'price_desc') sortedProducts.sort((a, b) => b.price - a.price);
                // 'newest' is default assumption from API

                return (
                    <div key={section._id} className="product-grid-container">
                        <div className="section-header">
                            <h2 className="section-title">{section.title}</h2>
                        </div>
                        <div className="product-grid">
                            {sortedProducts.slice(0, limit).map((product) => (
                                <ProductCard
                                    key={product._id}
                                    product={product}
                                    initialIsWishlisted={wishlistIds.includes(product._id)}
                                />
                            ))}
                        </div>
                    </div>
                );

            case 'newsletter':
                return (
                    <div key={section._id} className="newsletter-section">
                        <div className="newsletter-content">
                            <h2 className="newsletter-title">{section.title || 'Subscribe & Save'}</h2>
                            <p className="newsletter-text">{section.content.text || 'Join our newsletter for exclusive offers.'}</p>
                            <form className="newsletter-form" onSubmit={(e) => e.preventDefault()}>
                                <input type="email" placeholder={section.content.placeholder || 'Enter your email'} className="newsletter-input" />
                                <button type="submit" className="newsletter-btn">Subscribe</button>
                            </form>
                        </div>
                    </div>
                );

            case 'feature_block':
                return (
                    <div key={section._id} className="feature-block">
                        <h2 className="feature-title">{section.title}</h2>
                        <p className="feature-text">{section.content.text}</p>
                    </div>
                );

            default:
                return null;
        }
    };

    if (loading) return <div className="home-loading">Loading amazing products...</div>;
    if (error) return <div className="home-error">{error}</div>;

    return (
        <div className="home-container">
            {sections.length > 0 ? (
                sections.map(section => renderSection(section))
            ) : (
                <div style={{ textAlign: 'center', padding: '4rem', color: '#64748b' }}>
                    <h2>Welcome to Buyora</h2>
                    <p>No content is configured for the home page yet.</p>
                </div>
            )}
        </div>
    );
};

export default HomePage;
