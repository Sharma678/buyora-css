import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const OrderListPage = () => {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    useEffect(() => {
        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
        } else {
            const fetchOrders = async () => {
                try {
                    const config = {
                        headers: { Authorization: `Bearer ${userInfo.token}` }
                    };
                    const { data } = await axios.get('/api/orders', config);
                    setOrders(data);
                    setLoading(false);
                } catch (err) {
                    setError(err.message);
                    setLoading(false);
                }
            };
            fetchOrders();
        }
    }, [navigate, userInfo]);

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <h1>Orders</h1>
            {loading ? <div>Loading...</div> : error ? <div>{error}</div> : (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid #ddd', textAlign: 'left' }}>
                            <th style={{ padding: '0.5rem' }}>ID</th>
                            <th style={{ padding: '0.5rem' }}>USER</th>
                            <th style={{ padding: '0.5rem' }}>DATE</th>
                            <th style={{ padding: '0.5rem' }}>TOTAL</th>
                            <th style={{ padding: '0.5rem' }}>PAID</th>
                            <th style={{ padding: '0.5rem' }}>DELIVERED</th>
                            <th style={{ padding: '0.5rem' }}>STATUS</th>
                            <th style={{ padding: '0.5rem' }}>ACTIONS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {orders.map(order => (
                            <tr key={order._id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '0.5rem' }}>{order._id}</td>
                                <td style={{ padding: '0.5rem' }}>{order.user && order.user.name}</td>
                                <td style={{ padding: '0.5rem' }}>{order.createdAt.substring(0, 10)}</td>
                                <td style={{ padding: '0.5rem' }}>${order.totalPrice}</td>
                                <td style={{ padding: '0.5rem' }}>{order.isPaid ? order.paidAt.substring(0, 10) : 'No'}</td>
                                <td style={{ padding: '0.5rem' }}>{order.isDelivered ? order.deliveredAt.substring(0, 10) : 'No'}</td>
                                <td style={{ padding: '0.5rem' }}>{order.status}</td>
                                <td style={{ padding: '0.5rem' }}>
                                    <Link to={`/order/${order._id}`} className="btn btn-light" style={{ fontSize: '0.8rem' }}>
                                        Details
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default OrderListPage;
