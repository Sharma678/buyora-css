import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';

const SearchPage = () => {
    const location = useLocation();
    const query = new URLSearchParams(location.search).get('q');

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchSearchResults = async () => {
            setLoading(true);
            try {
                const { data } = await axios.get(`/api/products?keyword=${query}&pageSize=100`);
                setProducts(data.products);
                setLoading(false);
            } catch (err) {
                setError(err.message);
                setLoading(false);
            }
        };

        if (query) {
            fetchSearchResults();
        }
    }, [query]);

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <h1>Search Results for "{query}"</h1>
            {loading ? (
                <div>Loading...</div>
            ) : error ? (
                <div>{error}</div>
            ) : products.length === 0 ? (
                <div>No products found matching your search.</div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '2rem' }}>
                    {products.map((product) => (
                        <div key={product._id} className="card">
                            <div style={{ height: '200px', backgroundColor: '#f1f5f9', marginBottom: '1rem', borderRadius: '0.25rem', overflow: 'hidden' }}>
                                <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                            <Link to={`/product/${product._id}`}>
                                <h3>{product.name}</h3>
                            </Link>
                            <p style={{ fontWeight: 'bold', fontSize: '1.25rem' }}>{formatPrice(product.price || 0)}</p>
                            <p style={{ fontSize: '0.9rem', color: '#666' }}>SKU: {product.sku}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default SearchPage;
