import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import ProductCard from '../components/ProductCard';
import './SearchPage.css';

const SearchPage = () => {
    const location = useLocation();
    const query = new URLSearchParams(location.search).get('q') || '';
    const category = new URLSearchParams(location.search).get('category') || '';

    const [products, setProducts] = useState([]);
    const [wishlistIds, setWishlistIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setError(null);
            try {
                // Fetch Products
                const { data: searchData } = await axios.get(`/api/products?keyword=${query}&category=${category}&pageSize=100`);
                setProducts(searchData.products);

                // Fetch Wishlist if logged in
                if (userInfo) {
                    const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
                    const { data: wishlistData } = await axios.get('/api/wishlist', config);
                    setWishlistIds(wishlistData.map(item => item.product));
                }

                setLoading(false);
            } catch (err) {
                setError(err.response?.data?.message || err.message);
                setLoading(false);
            }
        };

        if (query || category) {
            fetchData();
        } else {
            // Case where no query is provided? Just clear or show text
            setLoading(false);
            setProducts([]);
        }
    }, [query, category]);

    return (
        <div className="search-page-container">
            <div className="search-header">
                <h1 className="search-title">Search Results</h1>
                <p className="search-subtitle">
                    {loading ? 'Searching...' : `Found ${products.length} result(s) ${category ? `in "${category}"` : ''} ${query ? `for "${query}"` : ''}`}
                </p>
            </div>

            {loading ? (
                <div className="search-loading">Searching your amazing items...</div>
            ) : error ? (
                <div className="search-error">Error: {error}</div>
            ) : products.length === 0 ? (
                <div className="search-no-results">
                    <svg xmlns="http://www.w3.org/2000/svg" className="search-no-results-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <h3>No results found</h3>
                    <p>We couldn't find any products matching {category ? `category "${category}"` : ''} {query ? `and query "${query}"` : ''}. Try checking your spelling or using different keywords.</p>
                </div>
            ) : (
                <div className="search-grid">
                    {products.map((product) => (
                        <ProductCard
                            key={product._id}
                            product={product}
                            initialIsWishlisted={wishlistIds.includes(product._id)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default SearchPage;
