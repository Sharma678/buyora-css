import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';

const OrderPage = () => {
    const { id } = useParams();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    const getOrder = async () => {
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };
            const { data } = await axios.get(`/api/orders/${id}`, config);
            setOrder(data);
            setLoading(false);
        } catch (err) {
            setError(err.response?.data?.message || err.message);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!userInfo) {
            // redirect or handle
        }
        getOrder();
    }, [id]);

    const payHandler = async () => {
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };
            const paymentResult = {
                id: 'mock_payment_id',
                status: 'COMPLETED',
                update_time: String(new Date()),
                email_address: userInfo.email
            };
            await axios.put(`/api/orders/${id}/pay`, paymentResult, config);
            getOrder();
        } catch (err) {
            alert(err.message);
        }
    };

    const deliverHandler = async () => {
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };
            await axios.put(`/api/orders/${id}/status`, { status: 'DELIVERED' }, config);
            getOrder();
        } catch (err) {
            alert(err.message);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (error) return <div>{error}</div>;

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <h1>Order {order._id}</h1>
            <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '2rem' }}>
                <div>
                    <div className="card" style={{ marginBottom: '1rem' }}>
                        <h2>Shipping</h2>
                        <p><strong>Name: </strong> {order.user.name}</p>
                        <p><strong>Email: </strong> <a href={`mailto:${order.user.email}`}>{order.user.email}</a></p>
                        <p>
                            <strong>Address: </strong>
                            {order.shippingAddress.address}, {order.shippingAddress.city}{' '}
                            {order.shippingAddress.postalCode}, {order.shippingAddress.country}
                        </p>
                        {order.isDelivered ? (
                            <div style={{ padding: '1rem', backgroundColor: '#d1fae5', color: '#065f46' }}>Delivered on {order.deliveredAt}</div>
                        ) : (
                            <div style={{ padding: '1rem', backgroundColor: '#fee2e2', color: '#991b1b' }}>Not Delivered</div>
                        )}
                    </div>

                    <div className="card" style={{ marginBottom: '1rem' }}>
                        <h2>Payment Method</h2>
                        <p>
                            <strong>Method: </strong>
                            {order.paymentMethod}
                        </p>
                        {order.isPaid ? (
                            <div style={{ padding: '1rem', backgroundColor: '#d1fae5', color: '#065f46' }}>Paid on {order.paidAt}</div>
                        ) : (
                            <div style={{ padding: '1rem', backgroundColor: '#fee2e2', color: '#991b1b' }}>Not Paid</div>
                        )}
                    </div>

                    <div className="card" style={{ marginBottom: '1rem' }}>
                        <h2>Order Items</h2>
                        {order.orderItems.length === 0 ? <p>Order is empty</p> : (
                            <div>
                                {order.orderItems.map((item, index) => (
                                    <div key={index} style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #eee', padding: '0.5rem 0' }}>
                                        <img src={item.image} alt={item.name} style={{ width: '50px', marginRight: '1rem' }} />
                                        <Link to={`/product/${item.product}`} style={{ flexGrow: 1 }}>{item.name}</Link>
                                        <div>{item.qty} x {formatPrice(item.price)} = {formatPrice(item.qty * item.price)}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                <div>
                    <div className="card">
                        <h2>Order Summary</h2>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span>Items</span>
                            <span>{formatPrice(order.itemsPrice)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span>Shipping</span>
                            <span>{formatPrice(order.shippingPrice)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span>Tax</span>
                            <span>{formatPrice(order.taxPrice)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontWeight: 'bold' }}>
                            <span>Total</span>
                            <span>{formatPrice(order.totalPrice)}</span>
                        </div>
                        {!order.isPaid && order.paymentMethod !== 'COD' && (
                            <button className="btn btn-primary" style={{ width: '100%' }} onClick={payHandler}>
                                Mock Pay Now
                            </button>
                        )}
                        {!order.isPaid && order.paymentMethod === 'COD' && (
                            <div style={{ textAlign: 'center', fontWeight: 'bold' }}>Cash on Delivery</div>
                        )}
                        {userInfo && userInfo.isAdmin && !order.isDelivered && (
                            <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} onClick={deliverHandler}>
                                Mark As Delivered
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrderPage;
