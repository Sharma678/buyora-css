import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { auth } from '../firebase';
import { formatPrice } from '../utils/formatters';
import './ProfilePage.css';

const ProfilePage = () => {
    const navigate = useNavigate();
    const [userInfo, setUserInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));
    const [activeTab, setActiveTab] = useState('profile');

    // Profile State
    const [name, setName] = useState(userInfo?.name || '');
    const [phone, setPhone] = useState(userInfo?.phoneNumber || '');
    const [email, setEmail] = useState(userInfo?.email || '');
    const [profileMessage, setProfileMessage] = useState('');

    // Addresses State
    const [addresses, setAddresses] = useState([]);
    const [loadingAddresses, setLoadingAddresses] = useState(false);
    const [showAddAddress, setShowAddAddress] = useState(false);
    const [newAddress, setNewAddress] = useState({ fullName: '', phoneNumber: '', address: '', city: '', postalCode: '', country: '' });

    // Orders State
    const [orders, setOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);

    // Password State
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordMessage, setPasswordMessage] = useState('');

    useEffect(() => {
        if (!userInfo) {
            navigate('/login');
        } else {
            if (activeTab === 'addresses') fetchAddresses();
            if (activeTab === 'orders') fetchOrders();
        }
    }, [userInfo, navigate, activeTab]);

    // --- Profile Handlers ---
    const updateProfileHandler = async (e) => {
        e.preventDefault();
        try {
            const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
            const { data } = await axios.put('/api/users/profile', { name, phoneNumber: phone }, config);
            localStorage.setItem('userInfo', JSON.stringify(data));
            setUserInfo(data);
            setProfileMessage('Profile updated successfully');
            setTimeout(() => setProfileMessage(''), 3000);
        } catch (error) {
            setProfileMessage('Error updating profile');
        }
    };

    // --- Address Handlers ---
    const fetchAddresses = async () => {
        setLoadingAddresses(true);
        try {
            const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
            const { data } = await axios.get('/api/users/profile/addresses', config);
            setAddresses(data);
        } catch (error) {
            console.error(error);
        }
        setLoadingAddresses(false);
    };

    const addAddressHandler = async (e) => {
        e.preventDefault();
        try {
            const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
            await axios.post('/api/users/profile/addresses', newAddress, config);
            setShowAddAddress(false);
            setNewAddress({ fullName: '', phoneNumber: '', address: '', city: '', postalCode: '', country: '' });
            fetchAddresses();
        } catch (error) {
            alert('Failed to add address');
        }
    };

    const deleteAddressHandler = async (id) => {
        if (!window.confirm('Delete this address?')) return;
        try {
            const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
            await axios.delete(`/api/users/profile/addresses/${id}`, config);
            fetchAddresses();
        } catch (error) {
            alert('Failed to delete address');
        }
    };

    const setDefaultHandler = async (id) => {
        try {
            const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
            await axios.put(`/api/users/profile/addresses/${id}`, { isDefault: true }, config);
            fetchAddresses();
        } catch (error) {
            alert('Failed to set default');
        }
    };

    // --- Order Handlers --- 
    const fetchOrders = async () => {
        setLoadingOrders(true);
        try {
            const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
            const { data } = await axios.get('/api/orders/myorders', config);
            setOrders(data);
        } catch (error) {
            console.error(error);
        }
        setLoadingOrders(false);
    };

    // --- Security Handlers ---
    const changePasswordHandler = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setPasswordMessage('Passwords do not match');
            return;
        }

        const user = auth.currentUser;
        if (user) {
            try {
                // Re-authenticate
                const credential = EmailAuthProvider.credential(user.email, currentPassword);
                await reauthenticateWithCredential(user, credential);
                await updatePassword(user, newPassword);
                setPasswordMessage('Password updated successfully');
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
            } catch (error) {
                setPasswordMessage(error.message || 'Error updating password');
            }
        } else {
            setPasswordMessage('Please relogin to update password');
        }
    };

    const handleLogout = async () => {
        await signOut(auth);
        localStorage.removeItem('userInfo');
        navigate('/login');
    };

    return (
        <div className="profile-container">
            <div className="profile-layout">
                {/* Sidebar */}
                <div className="profile-sidebar">
                    <div className="profile-user-info">
                        <div className="profile-user-name">{userInfo?.name || 'User'}</div>
                        <div className="profile-user-email">{userInfo?.email}</div>
                    </div>
                    <nav className="profile-nav">
                        <button
                            className={`profile-nav-item ${activeTab === 'profile' ? 'active' : ''}`}
                            onClick={() => setActiveTab('profile')}
                        >
                            <span>👤</span> User Profile
                        </button>
                        <button
                            className={`profile-nav-item ${activeTab === 'addresses' ? 'active' : ''}`}
                            onClick={() => setActiveTab('addresses')}
                        >
                            <span>📍</span> Addresses
                        </button>
                        <button
                            className={`profile-nav-item ${activeTab === 'orders' ? 'active' : ''}`}
                            onClick={() => setActiveTab('orders')}
                        >
                            <span>📦</span> My Orders
                        </button>
                        <button
                            className={`profile-nav-item ${activeTab === 'security' ? 'active' : ''}`}
                            onClick={() => setActiveTab('security')}
                        >
                            <span>🔒</span> Security
                        </button>
                        <button
                            className="profile-nav-item"
                            onClick={handleLogout}
                            style={{ color: '#ef4444' }}
                        >
                            <span>🚪</span> Logout
                        </button>
                    </nav>
                </div>

                {/* Content */}
                <div className="profile-content">
                    {/* PROFILE TAB */}
                    {activeTab === 'profile' && (
                        <div>
                            <h2 className="section-title">Personal Information</h2>
                            {profileMessage && <div style={{ marginBottom: '1rem', color: profileMessage.includes('Error') ? 'red' : 'green' }}>{profileMessage}</div>}
                            <form onSubmit={updateProfileHandler}>
                                <div className="form-group">
                                    <label className="form-label">Full Name</label>
                                    <input type="text" className="form-input" value={name} onChange={(e) => setName(e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Email Address (Cannot be changed)</label>
                                    <input type="email" className="form-input" value={email} disabled />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Phone Number</label>
                                    <input type="tel" className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
                                </div>
                                <button type="submit" className="btn-primary">Update Profile</button>
                            </form>
                        </div>
                    )}

                    {/* ADDRESSES TAB */}
                    {activeTab === 'addresses' && (
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.75rem' }}>
                                <h2 style={{ fontSize: '1.5rem', fontWeight: '600', margin: 0 }}>My Addresses</h2>
                                <button className="btn-primary" onClick={() => setShowAddAddress(!showAddAddress)}>
                                    {showAddAddress ? 'Cancel' : '+ Add New'}
                                </button>
                            </div>

                            {showAddAddress && (
                                <form onSubmit={addAddressHandler} style={{ marginBottom: '2rem', padding: '1.5rem', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
                                    <div className="form-group">
                                        <label className="form-label">Full Name</label>
                                        <input className="form-input" value={newAddress.fullName} onChange={e => setNewAddress({ ...newAddress, fullName: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Address</label>
                                        <input className="form-input" value={newAddress.address} onChange={e => setNewAddress({ ...newAddress, address: e.target.value })} required />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                        <div className="form-group">
                                            <label className="form-label">City</label>
                                            <input className="form-input" value={newAddress.city} onChange={e => setNewAddress({ ...newAddress, city: e.target.value })} required />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Postal Code</label>
                                            <input className="form-input" value={newAddress.postalCode} onChange={e => setNewAddress({ ...newAddress, postalCode: e.target.value })} required />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                        <div className="form-group">
                                            <label className="form-label">Country</label>
                                            <input className="form-input" value={newAddress.country} onChange={e => setNewAddress({ ...newAddress, country: e.target.value })} required />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Phone Number</label>
                                            <input className="form-input" value={newAddress.phoneNumber} onChange={e => setNewAddress({ ...newAddress, phoneNumber: e.target.value })} required />
                                        </div>
                                    </div>
                                    <button type="submit" className="btn-primary">Save Address</button>
                                </form>
                            )}

                            {loadingAddresses ? <p>Loading...</p> : (
                                <div className="address-grid">
                                    {addresses.map(addr => (
                                        <div key={addr.id} className={`address-card ${addr.isDefault ? 'default' : ''}`}>
                                            {addr.isDefault && <span className="default-badge">Default</span>}
                                            <div style={{ fontWeight: '600', marginBottom: '0.5rem' }}>{addr.fullName}</div>
                                            <div style={{ color: '#555', fontSize: '0.9rem', marginBottom: '1rem' }}>
                                                {addr.address}<br />
                                                {addr.city}, {addr.postalCode}<br />
                                                {addr.country}<br />
                                                Phone: {addr.phoneNumber}
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <button className="btn-danger" onClick={() => deleteAddressHandler(addr.id)}>Remove</button>
                                                {!addr.isDefault && (
                                                    <button className="btn-secondary" onClick={() => setDefaultHandler(addr.id)}>Set Default</button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {addresses.length === 0 && !showAddAddress && <p>No addresses found.</p>}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ORDERS TAB */}
                    {activeTab === 'orders' && (
                        <div>
                            <h2 className="section-title">Order History</h2>
                            {loadingOrders ? <p>Loading orders...</p> : (
                                <div>
                                    {orders.length === 0 ? <p>No orders found.</p> : (
                                        orders.map(order => (
                                            <div key={order._id} className="order-item">
                                                <div className="order-header">
                                                    <div className="order-info">
                                                        <div className="order-id">ORDER #{order._id.substring(0, 10)}...</div>
                                                        <div>{new Date(order.createdAt).toLocaleDateString()}</div>
                                                    </div>
                                                    <div className="order-info">
                                                        <div>Total: <strong>{formatPrice(order.totalPrice)}</strong></div>
                                                        <span className={`order-status status-${order.status?.toLowerCase() || 'placed'}`}>
                                                            {order.status || 'Placed'}
                                                        </span>
                                                    </div>
                                                    <button className="btn-secondary" onClick={() => navigate(`/order/${order._id}`)}>View Details</button>
                                                </div>
                                                <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto' }}>
                                                    {order.orderItems.map((item, idx) => (
                                                        <div key={idx} style={{ flexShrink: 0, width: '60px', height: '60px', border: '1px solid #eee', padding: '2px' }}>
                                                            <img src={item.image} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* SECURITY TAB */}
                    {activeTab === 'security' && (
                        <div>
                            <h2 className="section-title">Security Settings</h2>
                            {passwordMessage && <div style={{ marginBottom: '1rem', color: passwordMessage.includes('success') ? 'green' : 'red' }}>{passwordMessage}</div>}
                            <form onSubmit={changePasswordHandler} style={{ maxWidth: '400px' }}>
                                <div className="form-group">
                                    <label className="form-label">Current Password</label>
                                    <input
                                        type="password"
                                        className="form-input"
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">New Password</label>
                                    <input
                                        type="password"
                                        className="form-input"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Confirm New Password</label>
                                    <input
                                        type="password"
                                        className="form-input"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                    />
                                </div>
                                <button type="submit" className="btn-primary">Update Password</button>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
