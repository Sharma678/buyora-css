import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { formatPrice } from '../utils/formatters';
import './HomePage.css';

import ProductCard from '../components/ProductCard';

const HomePage = () => {
    const [sections, setSections] = useState([]);
    const [products, setProducts] = useState([]);
    const [wishlistIds, setWishlistIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch content sections
                const { data: sectionsData } = await axios.get('/api/content/sections');
                setSections(sectionsData);

                // Fetch products (for default grid if enabled or dynamic sections)
                const { data: productsData } = await axios.get('/api/products?pageSize=8');
                setProducts(productsData.products);

                // Fetch Wishlist if logged in
                if (userInfo) {
                    const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
                    const { data: wishlistData } = await axios.get('/api/wishlist', config);
                    setWishlistIds(wishlistData.map(item => item.product)); // Assuming item.product is ID or object with ID
                }

                setLoading(false);
            } catch (err) {
                setError(err.response?.data?.message || err.message);
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) return <div className="home-loading">Loading amazing products...</div>;
    if (error) return <div className="home-error">Error: {error}</div>;

    const renderSection = (section) => {
        switch (section.type) {
            case 'hero_slider':
                // Simplified slider - just first image or simple layout
                const slides = section.content.slides || [];
                if (slides.length === 0) return null;
                const heroSlide = slides[0];
                return (
                    <div key={section._id} className="hero-wrapper">
                        <img
                            src={heroSlide?.image}
                            alt={heroSlide?.title}
                            className="hero-img"
                        />
                        <div className="hero-content">
                            <h1 className="hero-title">{heroSlide?.title}</h1>
                            <Link to={heroSlide?.link || '/'} className="hero-btn">
                                {heroSlide?.buttonText || 'Shop Now'}
                            </Link>
                        </div>
                    </div>
                );
            case 'product_grid':
                return (
                    <div key={section._id} className="product-grid-container">
                        <div className="section-header">
                            <h2 className="section-title">{section.title}</h2>
                        </div>
                        <div className="product-grid">
                            {products.slice(0, section.content.limit || 8).map((product) => (
                                <ProductCard
                                    key={product._id}
                                    product={product}
                                    initialIsWishlisted={wishlistIds.includes(product._id)}
                                />
                            ))}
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

    return (
        <div className="home-container">
            {sections.length > 0 ? (
                sections.map(section => renderSection(section))
            ) : (
                // Fallback if no sections
                <div className="product-grid-container">
                    <div className="section-header">
                        <h1 className="section-title">Latest Products</h1>
                    </div>
                    <div className="product-grid">
                        {products.map((product) => (
                            <ProductCard
                                key={product._id}
                                product={product}
                                initialIsWishlisted={wishlistIds.includes(product._id)}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default HomePage;
