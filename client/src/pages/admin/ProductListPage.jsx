import { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../../utils/formatters';
import CreateProductModal from '../../components/CreateProductModal';

const ProductListPage = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'desc' });
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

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

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const processedProducts = useMemo(() => {
        let result = [...products];

        // 1. Filter by Search
        if (searchQuery) {
            const lowerQuery = searchQuery.toLowerCase();
            result = result.filter(p =>
                p.name.toLowerCase().includes(lowerQuery) ||
                p.brand.toLowerCase().includes(lowerQuery)
            );
        }

        // 2. Filter by Category
        if (filterCategory) {
            result = result.filter(p => p.category?.name === filterCategory);
        }

        // 3. Sort
        if (sortConfig.key) {
            result.sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];

                // Handle nested keys if any (e.g. category.name)
                if (sortConfig.key === 'category') {
                    aValue = a.category?.name || '';
                    bValue = b.category?.name || '';
                }

                if (typeof aValue === 'string') {
                    aValue = aValue.toLowerCase();
                    bValue = bValue.toLowerCase();
                }

                if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
        }

        return result;
    }, [products, searchQuery, filterCategory, sortConfig]);

    const uniqueCategories = useMemo(() => {
        const cats = products.map(p => p.category?.name).filter(Boolean);
        return [...new Set(cats)];
    }, [products]);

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

    if (loading) return <div style={{ padding: '2rem', color: '#64748b' }}>Loading products...</div>;
    if (error) return <div style={{ padding: '2rem', color: '#ef4444' }}>{error}</div>;

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>Products</h1>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <Link to="/admin/products/bulk" className="btn" style={{
                        backgroundColor: 'white',
                        border: '1px solid #cbd5e1',
                        color: '#475569',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.6rem 1rem',
                        borderRadius: '0.5rem',
                        fontWeight: '600',
                        textDecoration: 'none',
                        transition: 'all 0.2s'
                    }}>
                        <i className="fas fa-upload"></i> Bulk Upload
                    </Link>
                    <button className="btn" onClick={() => setIsCreateModalOpen(true)} style={{
                        backgroundColor: '#7c3aed',
                        color: 'white',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.6rem 1rem',
                        borderRadius: '0.5rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s'
                    }}>
                        <i className="fas fa-plus"></i> Create Product
                    </button>
                </div>
            </div>

            {/* Search and Filter Toolbar */}
            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <input
                    type="text"
                    placeholder="Search by name or brand..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                        padding: '0.6rem 1rem',
                        border: '1px solid #cbd5e1',
                        borderRadius: '0.5rem',
                        width: '300px',
                        outline: 'none',
                        color: '#334155'
                    }}
                />
                <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    style={{
                        padding: '0.6rem 1rem',
                        border: '1px solid #cbd5e1',
                        borderRadius: '0.5rem',
                        backgroundColor: 'white',
                        color: '#334155',
                        outline: 'none',
                        cursor: 'pointer'
                    }}
                >
                    <option value="">All Categories</option>
                    {uniqueCategories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                    ))}
                </select>
            </div>

            <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '0.75rem', overflow: 'hidden', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                {/* ID Column Removed */}
                                <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Name {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                                </th>
                                <th onClick={() => handleSort('price')} style={{ cursor: 'pointer', padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Price {sortConfig.key === 'price' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                                </th>
                                <th onClick={() => handleSort('category')} style={{ cursor: 'pointer', padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Category {sortConfig.key === 'category' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                                </th>
                                <th onClick={() => handleSort('brand')} style={{ cursor: 'pointer', padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Brand {sortConfig.key === 'brand' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                                </th>
                                <th onClick={() => handleSort('isActive')} style={{ cursor: 'pointer', padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Status {sortConfig.key === 'isActive' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                                </th>
                                <th onClick={() => handleSort('countInStock')} style={{ cursor: 'pointer', padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    In Stock {sortConfig.key === 'countInStock' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                                </th>
                                <th style={{ padding: '1rem 1.5rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {processedProducts.map(product => (
                                <tr key={product._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    {/* ID Cell Removed */}
                                    <td style={{ padding: '1rem 1.5rem', fontWeight: '500', color: '#0f172a' }}>
                                        {product.name}
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem', fontWeight: '600', color: '#0f172a' }}>
                                        {formatPrice(product.price)}
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem', color: '#475569' }}>
                                        {product.category?.name || '-'}
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem', color: '#475569' }}>
                                        {product.brand}
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem' }}>
                                        <span style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            padding: '0.25rem 0.75rem',
                                            borderRadius: '9999px',
                                            fontSize: '0.75rem',
                                            fontWeight: '600',
                                            backgroundColor: product.isActive ? '#dcfce7' : '#fee2e2',
                                            color: product.isActive ? '#166534' : '#991b1b'
                                        }}>
                                            {product.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem', fontWeight: '600', color: product.countInStock > 0 ? '#1eb980' : '#ef4444' }}>
                                        {product.countInStock}
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                            <Link to={`/admin/product/${product._id}/edit`} className="btn" style={{
                                                padding: '0.4rem 0.8rem',
                                                backgroundColor: '#f1f5f9',
                                                color: '#475569',
                                                borderRadius: '0.375rem',
                                                fontSize: '0.85rem',
                                                textDecoration: 'none',
                                                border: '1px solid #e2e8f0',
                                                fontWeight: '500'
                                            }}>
                                                Edit
                                            </Link>
                                            <button
                                                className="btn"
                                                onClick={() => toggleActiveHandler(product._id)}
                                                style={{
                                                    padding: '0.4rem 0.8rem',
                                                    backgroundColor: 'white',
                                                    color: product.isActive ? '#d97706' : '#10b981',
                                                    border: `1px solid ${product.isActive ? '#fcd34d' : '#86efac'}`,
                                                    borderRadius: '0.375rem',
                                                    fontSize: '0.85rem',
                                                    fontWeight: '500',
                                                    cursor: 'pointer'
                                                }}
                                                title={product.isActive ? 'Suspend' : 'Activate'}
                                            >
                                                {product.isActive ? 'Disable' : 'Enable'}
                                            </button>
                                            <button
                                                className="btn"
                                                onClick={() => deleteHandler(product._id)}
                                                style={{
                                                    padding: '0.4rem',
                                                    backgroundColor: '#fee2e2',
                                                    color: '#ef4444',
                                                    border: '1px solid #fecaca',
                                                    borderRadius: '0.375rem',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}
                                                title="Delete"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: '1.25rem', height: '1.25rem' }}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                                </svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {processedProducts.length === 0 && (
                                <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                                        No products found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <CreateProductModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={fetchProducts}
            />
        </div>
    );
};

export default ProductListPage;
