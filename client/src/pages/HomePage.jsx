import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { formatPrice } from '../utils/formatters';
import './HomePage.css';

const HomePage = () => {
    const [sections, setSections] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch content sections
                const { data: sectionsData } = await axios.get('/api/content/sections');
                setSections(sectionsData);

                // Fetch products (for default grid if enabled or dynamic sections)
                const { data: productsData } = await axios.get('/api/products?pageSize=8');
                setProducts(productsData.products);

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
                                <div key={product._id} className="product-card">
                                    <div className="product-img-wrapper">
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            className="product-img"
                                        />
                                    </div>
                                    <div className="product-details">
                                        <Link to={`/product/${product._id}`} className="product-title-link">
                                            <h3 className="product-title">{product.name}</h3>
                                        </Link>
                                        <p className="product-price">{formatPrice(product.price)}</p>
                                    </div>
                                </div>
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
                            <div key={product._id} className="product-card">
                                <div className="product-img-wrapper">
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="product-img"
                                    />
                                </div>
                                <div className="product-details">
                                    <Link to={`/product/${product._id}`} className="product-title-link">
                                        <h3 className="product-title">{product.name}</h3>
                                    </Link>
                                    <p className="product-price">{formatPrice(product.price)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default HomePage;
