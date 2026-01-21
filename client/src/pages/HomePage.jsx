import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { formatPrice } from '../utils/formatters';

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

    if (loading) return <div className="container" style={{ padding: '2rem' }}>Loading...</div>;
    if (error) return <div className="container" style={{ padding: '2rem', color: 'red' }}>Error: {error}</div>;

    const renderSection = (section) => {
        switch (section.type) {
            case 'hero_slider':
                // Simplified slider - just first image or simple layout
                const slides = section.content.slides || [];
                if (slides.length === 0) return null;
                return (
                    <div key={section._id} style={{ marginBottom: '2rem', height: '400px', backgroundColor: '#e2e8f0', position: 'relative', overflow: 'hidden', borderRadius: '0.5rem' }}>
                        {/* Just show first for MVP */}
                        <img src={slides[0]?.image} alt={slides[0]?.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <div style={{ position: 'absolute', bottom: '2rem', left: '2rem', color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
                            <h1>{slides[0]?.title}</h1>
                            <Link to={slides[0]?.link || '/'} className="btn btn-primary">{slides[0]?.buttonText || 'Shop Now'}</Link>
                        </div>
                    </div>
                );
            case 'product_grid':
                // Filter products? For now just show latest
                return (
                    <div key={section._id} style={{ marginBottom: '2rem' }}>
                        <h2>{section.title}</h2>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '2rem' }}>
                            {products.slice(0, section.content.limit || 8).map((product) => (
                                <div key={product._id} className="card">
                                    <div style={{ height: '200px', backgroundColor: '#f1f5f9', marginBottom: '1rem', borderRadius: '0.25rem', overflow: 'hidden' }}>
                                        <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    </div>
                                    <Link to={`/product/${product._id}`}>
                                        <h3>{product.name}</h3>
                                    </Link>
                                    <p style={{ fontWeight: 'bold', fontSize: '1.25rem' }}>{formatPrice(product.price)}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'feature_block':
                return (
                    <div key={section._id} style={{ marginBottom: '2rem', padding: '2rem', backgroundColor: '#f8fafc', borderRadius: '0.5rem', textAlign: 'center' }}>
                        <h2>{section.title}</h2>
                        <p>{section.content.text}</p>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            {sections.length > 0 ? (
                sections.map(section => renderSection(section))
            ) : (
                // Fallback if no sections
                <div>
                    <h1>Latest Products</h1>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '2rem' }}>
                        {products.map((product) => (
                            <div key={product._id} className="card">
                                <div style={{ height: '200px', backgroundColor: '#f1f5f9', marginBottom: '1rem', borderRadius: '0.25rem', overflow: 'hidden' }}>
                                    <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                </div>
                                <Link to={`/product/${product._id}`}>
                                    <h3>{product.name}</h3>
                                </Link>
                                <p style={{ fontWeight: 'bold', fontSize: '1.25rem' }}>{formatPrice(product.price)}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default HomePage;
