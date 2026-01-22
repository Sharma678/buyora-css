import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { formatPrice } from '../../utils/formatters';

const DashboardPage = () => {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    useEffect(() => {
        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
            return;
        }

        const fetchData = async () => {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };

                const { data: ordersData } = await axios.get('/api/orders', config);
                setOrders(ordersData);

                const { data: productsData } = await axios.get('/api/products?pageSize=1000');
                setProducts(productsData.products);

                setLoading(false);
            } catch (err) {
                setError(err.message);
                setLoading(false);
            }
        };

        fetchData();
    }, [navigate, userInfo]);

    if (loading) return <div>Loading...</div>;
    if (error) return <div>{error}</div>;

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((acc, order) => acc + (order.isPaid ? Number(order.totalPrice) : 0), 0);
    const totalProducts = products.length;

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <h1>Dashboard</h1>

            <div style={{ marginBottom: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <Link to="/admin/products" className="btn btn-primary">Manage Products</Link>
                <Link to="/admin/orders" className="btn btn-primary">Manage Orders</Link>
                <Link to="/admin/categories" className="btn btn-primary">Manage Categories</Link>
                <Link to="/admin/content" className="btn btn-primary">Manage Content</Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2rem', marginBottom: '2rem' }}>
                <Link to="/admin/orders" className="card" style={{ textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
                    <h2>Total Sales</h2>
                    <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{formatPrice(totalRevenue)}</p>
                </Link>
                <Link to="/admin/orders" className="card" style={{ textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
                    <h2>Total Orders</h2>
                    <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{totalOrders}</p>
                </Link>
                <Link to="/admin/products" className="card" style={{ textAlign: 'center', textDecoration: 'none', color: 'inherit' }}>
                    <h2>Active Products</h2>
                    <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{totalProducts}</p>
                </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '2rem' }}>
                <div className="card">
                    <h2>Recent Orders</h2>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                                <th style={{ padding: '0.5rem' }}>ID</th>
                                <th style={{ padding: '0.5rem' }}>User</th>
                                <th style={{ padding: '0.5rem' }}>Total</th>
                                <th style={{ padding: '0.5rem' }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.slice(0, 5).map(order => (
                                <tr key={order._id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '0.5rem' }}><Link to={`/order/${order._id}`}>{order._id.substring(0, 8)}...</Link></td>
                                    <td style={{ padding: '0.5rem' }}>{order.user && order.user.name}</td>
                                    <td style={{ padding: '0.5rem' }}>{formatPrice(order.totalPrice)}</td>
                                    <td style={{ padding: '0.5rem' }}>{order.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="card" style={{ border: '1px solid #fee2e2' }}>
                    <h2 style={{ color: '#991b1b' }}><i className="fas fa-exclamation-triangle"></i> Low Stock Alerts</h2>
                    {products.filter(p => p.countInStock < 5).length === 0 ? (
                        <p>No low stock items.</p>
                    ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                                    <th style={{ padding: '0.5rem' }}>Product</th>
                                    <th style={{ padding: '0.5rem' }}>Stock</th>
                                    <th style={{ padding: '0.5rem' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.filter(p => p.countInStock < 5).map(p => (
                                    <tr key={p._id} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '0.5rem' }}>{p.name}</td>
                                        <td style={{ padding: '0.5rem', color: p.countInStock === 0 ? 'red' : 'orange', fontWeight: 'bold' }}>
                                            {p.countInStock}
                                        </td>
                                        <td style={{ padding: '0.5rem' }}>
                                            <Link to={`/admin/product/${p._id}/edit`} className="btn" style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }}>Edit</Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DashboardPage;
