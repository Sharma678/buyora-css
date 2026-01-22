import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../../utils/formatters';

const ProductListPage = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    const fetchProducts = async () => {
        try {
            // Need all products, including inactive
            const { data } = await axios.get('/api/products/all', {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            });
            setProducts(data.products);
            setLoading(false);
        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
        } else {
            fetchProducts();
        }
    }, [navigate, userInfo]);

    const createProductHandler = async () => {
        if (window.confirm('Are you sure you want to create a new product?')) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                const { data } = await axios.post('/api/products', {}, config);
                // Redirect to edit
                navigate(`/admin/product/${data._id}/edit`);
            } catch (err) {
                alert(err.response?.data?.message || err.message);
            }
        }
    };

    const toggleActiveHandler = async (id) => {
        if (window.confirm('Are you sure you want to change the status of this product?')) {
            try {
                const config = {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userInfo.token}`
                    }
                };
                const product = products.find(p => p._id === id);
                await axios.put(`/api/products/${id}`, { isActive: !product.isActive }, config);
                fetchProducts();
            } catch (err) {
                alert(err.message);
            }
        }
    };

    const deleteHandler = async (id) => {
        if (window.confirm('Are you sure you want to DELETE this product? This action cannot be undone.')) {
            try {
                const config = {
                    headers: {
                        Authorization: `Bearer ${userInfo.token}`
                    }
                };
                await axios.delete(`/api/products/${id}`, config);
                fetchProducts();
            } catch (err) {
                alert(err.message);
            }
        }
    };

    if (loading) return <div>Loading...</div>;
    if (error) return <div>{error}</div>;

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1>Products</h1>
                <div>
                    <Link to="/admin/products/bulk" className="btn btn-light" style={{ marginRight: '1rem' }}>
                        <i className="fas fa-upload"></i> Bulk Upload
                    </Link>
                    <button className="btn btn-primary" onClick={createProductHandler}>
                        <i className="fas fa-plus"></i> Create Product
                    </button>
                </div>
            </div>
            <table style={{ width: '100%', marginTop: '1rem', borderCollapse: 'collapse' }}>
                <thead>
                    <tr style={{ borderBottom: '1px solid #ddd', textAlign: 'left' }}>
                        <th style={{ padding: '0.5rem' }}>ID</th>
                        <th style={{ padding: '0.5rem' }}>NAME</th>
                        <th style={{ padding: '0.5rem' }}>PRICE</th>
                        <th style={{ padding: '0.5rem' }}>CATEGORY</th>
                        <th style={{ padding: '0.5rem' }}>BRAND</th>
                        <th style={{ padding: '0.5rem' }}>ACTIVE</th>
                        <th style={{ padding: '0.5rem' }}>ACTIONS</th>
                    </tr>
                </thead>
                <tbody>
                    {products.map(product => (
                        <tr key={product._id} style={{ borderBottom: '1px solid #eee' }}>
                            <td style={{ padding: '0.5rem' }}>{product._id}</td>
                            <td style={{ padding: '0.5rem' }}>{product.name}</td>
                            <td style={{ padding: '0.5rem' }}>{formatPrice(product.price)}</td>
                            <td style={{ padding: '0.5rem' }}>{product.category?.name}</td>
                            <td style={{ padding: '0.5rem' }}>{product.brand}</td>
                            <td style={{ padding: '0.5rem' }}>{product.isActive ? 'Yes' : 'No'}</td>
                            <td style={{ padding: '0.5rem' }}>
                                <Link to={`/admin/product/${product._id}/edit`} className="btn" style={{ marginRight: '0.5rem', backgroundColor: '#e2e8f0' }}>
                                    Edit
                                </Link>
                                <button className="btn" style={{ marginRight: '0.5rem', backgroundColor: product.isActive ? '#fbbf24' : '#10b981', color: 'black' }} onClick={() => toggleActiveHandler(product._id)}>
                                    {product.isActive ? 'Disable' : 'Enable'}
                                </button>
                                <button className="btn" style={{ backgroundColor: '#ef4444', color: 'white' }} onClick={() => deleteHandler(product._id)}>
                                    <i className="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default ProductListPage;
