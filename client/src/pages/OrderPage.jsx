import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';
import './OrderPage.css';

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
            // In a real app, use navigate('/login') here
            return;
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

    const updateStatusHandler = async (status) => {
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };
            await axios.put(`/api/orders/${id}/status`, { status }, config);
            getOrder();
        } catch (err) {
            alert(err.message);
        }
    };

    // Calculate tracker step
    const getTrackerStep = (status, isPaid, isDelivered) => {
        if (isDelivered) return 4; // Delivered
        if (status === 'OUT_FOR_DELIVERY') return 3;
        if (status === 'SHIPPED') return 2; // Shipped
        if (isPaid || status === 'CONFIRMED') return 1; // Confirmed/Paid/Preparing
        return 0; // Placed
    };

    if (loading) return <div className="loading-container">Loading Order Details...</div>;
    if (error) return <div className="error-container">{error}</div>;

    const activeStep = getTrackerStep(order.status, order.isPaid, order.isDelivered);
    const progressWidth = `${(activeStep / 3) * 100}%`;

    return (
        <div className="order-page-container">
            {/* Header */}
            <div className="order-header">
                <div className="order-title-group">
                    <h1>Order Details</h1>
                    <div className="order-meta">
                        <span>Ordered on {new Date(order.createdAt).toLocaleDateString()}</span>
                        <span>Order # {order._id}</span>
                    </div>
                </div>
                <div className="order-actions-top">
                    {order.isPaid && (
                        <Link to="#" className="action-link" onClick={(e) => e.preventDefault()}>Invoice</Link>
                    )}
                </div>
            </div>

            {/* Tracker */}
            <div className="tracker-container">
                <div className="tracker-mobile-status">
                    Status: {order.status} {order.isDelivered ? '(Delivered)' : ''}
                </div>
                <div className="tracker-bar">
                    <div className="tracker-progress" style={{ width: progressWidth }}></div>

                    <div className={`tracker-step ${activeStep >= 0 ? 'active' : ''} ${activeStep > 0 ? 'completed' : ''}`}>
                        <div className="step-circle"></div>
                        <div className="step-label">Ordered</div>
                    </div>
                    <div className={`tracker-step ${activeStep >= 1 ? 'active' : ''} ${activeStep > 1 ? 'completed' : ''}`}>
                        <div className="step-circle"></div>
                        <div className="step-label">{order.paymentMethod === 'COD' ? 'Confirmed' : 'Payment'}</div>
                    </div>
                    <div className={`tracker-step ${activeStep >= 2 ? 'active' : ''} ${activeStep > 2 ? 'completed' : ''}`}>
                        <div className="step-circle"></div>
                        <div className="step-label">Shipped</div>
                    </div>
                    <div className={`tracker-step ${activeStep >= 4 ? 'active' : ''} ${activeStep > 4 ? 'completed' : ''}`}>
                        <div className="step-circle"></div>
                        <div className="step-label">Delivered</div>
                    </div>
                </div>
            </div>

            {/* Info Grid */}
            <div className="order-info-grid">
                {/* Shipping Address */}
                <div className="info-card">
                    <h3>Shipping Address</h3>
                    <div className="info-content">
                        <p style={{ fontWeight: 600, color: '#0f172a' }}>{order.user.name}</p>
                        <p>{order.shippingAddress.address}</p>
                        <p>{order.shippingAddress.city}, {order.shippingAddress.postalCode}</p>
                        <p>{order.shippingAddress.country}</p>
                    </div>
                    <div className={`payment-status ${order.isDelivered ? 'status-paid' : 'status-unpaid'}`} style={{ marginTop: '1rem' }}>
                        {order.isDelivered ? `Delivered on ${new Date(order.deliveredAt).toLocaleDateString()}` : 'Not Delivered Yet'}
                    </div>
                </div>

                {/* Payment Method */}
                <div className="info-card">
                    <h3>Payment Method</h3>
                    <div className="info-content">
                        <p style={{ marginBottom: '0.5rem' }}><span className="info-label">Method:</span> <span className="info-val">{order.paymentMethod}</span></p>
                    </div>
                    <div className={`payment-status ${order.isPaid ? 'status-paid' : 'status-unpaid'}`}>
                        {order.isPaid ? `Paid on ${new Date(order.paidAt).toLocaleDateString()}` : 'Payment Pending'}
                    </div>
                    {!order.isPaid && order.paymentMethod !== 'COD' && (
                        <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} onClick={payHandler}>
                            Pay Now
                        </button>
                    )}
                </div>

                {/* Order Summary */}
                <div className="info-card">
                    <h3>Order Summary</h3>
                    <div className="info-content">
                        <div className="info-row">
                            <span>Item(s) Subtotal:</span>
                            <span>{formatPrice(order.itemsPrice)}</span>
                        </div>
                        <div className="info-row">
                            <span>Shipping:</span>
                            <span>{formatPrice(order.shippingPrice)}</span>
                        </div>
                        <div className="info-row">
                            <span>Tax:</span>
                            <span>{formatPrice(order.taxPrice)}</span>
                        </div>
                        <div className="info-row" style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0', fontWeight: 700, fontSize: '1.1rem', color: '#0f172a' }}>
                            <span>Grand Total:</span>
                            <span>{formatPrice(order.totalPrice)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Order Items */}
            <div className="order-items-container">
                <div className="items-header">Items in this Order</div>
                <div>
                    {order.orderItems.map((item, index) => (
                        <div key={index} className="order-item">
                            <img src={item.image} alt={item.name} className="item-img" />
                            <div className="item-details">
                                <Link to={`/product/${item.product}`} className="item-name">
                                    {item.name}
                                </Link>
                                <div className="item-meta">
                                    Quantity: <span style={{ fontWeight: 600, color: '#334155' }}>{item.qty}</span>
                                </div>
                                <button
                                    className="btn"
                                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem', marginTop: '0.5rem', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc' }}
                                    onClick={() => alert("Buy Again feature coming soon!")}
                                >
                                    Buy it again
                                </button>
                            </div>
                            <div className="item-price">
                                {formatPrice(item.price)}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Admin Actions */}
            {userInfo && userInfo.isAdmin && (
                <div className="admin-controls">
                    <div className="admin-title">Admin Actions</div>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        {!order.isDelivered && (
                            <>
                                <button className="btn btn-primary" onClick={() => updateStatusHandler('SHIPPED')}>
                                    Mark as Shipped
                                </button>
                                <button className="btn btn-primary" onClick={() => updateStatusHandler('DELIVERED')}>
                                    Mark as Delivered
                                </button>
                            </>
                        )}
                        {/* More status buttons could go here */}
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderPage;
