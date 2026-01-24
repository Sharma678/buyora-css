import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './ShippingPage.css';

const ShippingPage = () => {
    const navigate = useNavigate();
    const storedUserInfo = JSON.parse(localStorage.getItem('userInfo'));

    // State
    const [addresses, setAddresses] = useState([]);
    const [selectedAddressId, setSelectedAddressId] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [validating, setValidating] = useState(false);
    const [error, setError] = useState(null);

    // Form State
    const [formData, setFormData] = useState({
        fullName: '',
        phoneNumber: '',
        address: '',
        city: '',
        postalCode: '',
        country: ''
    });

    useEffect(() => {
        if (!storedUserInfo) {
            navigate('/login?redirect=shipping');
            return;
        }
        fetchAddresses();
    }, [navigate]);

    const fetchAddresses = async () => {
        try {
            setLoading(true);
            const config = {
                headers: {
                    Authorization: `Bearer ${storedUserInfo.token}`,
                },
            };
            const { data } = await axios.get('/api/users/profile/addresses', config);
            setAddresses(data);

            // Auto-select first address or previously selected if available in local storage logic?
            // For now, auto-select the first one if none selected
            if (data.length > 0 && !selectedAddressId) {
                // Check if we have one in local storage to match? 
                // Just default to first for simplicity
                setSelectedAddressId(data[0].id);
            }
            setLoading(false);
        } catch (err) {
            setError(err.response?.data?.message || err.message);
            setLoading(false);
        }
    };

    const handleAddressSelect = (id) => {
        setSelectedAddressId(id);
    };

    const handleDelete = async (e, id) => {
        e.stopPropagation(); // Prevent selection when clicking delete
        if (!window.confirm('Are you sure you want to delete this address?')) return;

        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${storedUserInfo.token}`,
                },
            };
            await axios.delete(`/api/users/profile/addresses/${id}`, config);
            // Remove from state immediately
            const updated = addresses.filter(addr => addr.id !== id);
            setAddresses(updated);
            if (selectedAddressId === id && updated.length > 0) {
                setSelectedAddressId(updated[0].id);
            } else if (updated.length === 0) {
                setSelectedAddressId(null);
            }
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to delete address');
        }
    };

    const handleFormChange = (e) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${storedUserInfo.token}`,
                },
            };
            await axios.post('/api/users/profile/addresses', formData, config);
            setShowAddForm(false);
            setFormData({ fullName: '', phoneNumber: '', address: '', city: '', postalCode: '', country: '' });
            fetchAddresses(); // Refresh list
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to add address');
        }
    };

    const handleContinue = async () => {
        if (!selectedAddressId) {
            alert('Please select a shipping address');
            return;
        }

        const selectedAddr = addresses.find(addr => addr.id === selectedAddressId);

        setValidating(true);

        // Validate Pincode Serviceability
        try {
            // Check if backend service actually exists first (in case running without new backend code)
            // But we assume full stack control here.
            const { data } = await axios.get(`/api/locations/check/${selectedAddr.postalCode}`);
            if (!data.deliverable) {
                alert(`Sorry, we currently do not deliver to ${selectedAddr.postalCode}. Please choose another address.`);
                setValidating(false);
                return;
            }

            // Success - proceed
            // Save to local storage for the Order/Payment flow compatibility
            localStorage.setItem('shippingAddress', JSON.stringify({
                address: selectedAddr.address,
                city: selectedAddr.city,
                postalCode: selectedAddr.postalCode,
                country: selectedAddr.country,
                // Add extra fields if needed by backend later, but existing flow uses these 4 primarily
                // Maybe extend existing flow to use fullName/phone too?
                // Keeping it compatible with existing ShippingPage interface
            }));
            navigate('/payment');

        } catch (err) {
            // If 404 (not found in DB) or 500
            // Assuming strict whitelist: if not found, not deliverable.
            alert(`Sorry, service is not available for pincode ${selectedAddr.postalCode}.`);
            setValidating(false);
            return;
        }
    };

    if (loading) return <div className="shipping-container">Loading addresses...</div>;

    return (
        <div className="shipping-container">
            <div className="shipping-card">
                <h1 className="shipping-title">Shipping Address</h1>

                {error && <div style={{ color: 'red', textAlign: 'center', marginBottom: '1rem' }}>{error}</div>}

                {/* Address List */}
                {addresses.length === 0 && !showAddForm ? (
                    <div className="no-addresses">
                        <p>No saved shipping addresses found.</p>
                        <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowAddForm(true)}>
                            Add New Address
                        </button>
                    </div>
                ) : (
                    <>
                        {!showAddForm && (
                            <>
                                <div className="address-grid">
                                    {addresses.map((addr) => (
                                        <div
                                            key={addr.id}
                                            className={`address-item ${selectedAddressId === addr.id ? 'selected' : ''}`}
                                            onClick={() => handleAddressSelect(addr.id)}
                                        >
                                            <div className="address-header">
                                                <span className="address-name">{addr.fullName}</span>
                                                {selectedAddressId === addr.id && (
                                                    <span style={{ color: 'var(--primary-color)', fontSize: '1.2rem' }}>✓</span>
                                                )}
                                            </div>
                                            <div className="address-details">
                                                <div>{addr.address}</div>
                                                <div>{addr.city}, {addr.postalCode}</div>
                                                <div>{addr.country}</div>
                                                <div style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>📞 {addr.phoneNumber}</div>
                                            </div>
                                            <div className="address-actions">
                                                <button className="action-btn delete" onClick={(e) => handleDelete(e, addr.id)}>Delete</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="add-address-btn-container">
                                    <button className="btn-secondary" onClick={() => setShowAddForm(true)}>+ Add Another Address</button>
                                </div>

                                <button className="shipping-btn" onClick={handleContinue} disabled={validating} style={{ opacity: validating ? 0.7 : 1 }}>
                                    {validating ? 'Verifying Serviceability...' : 'Continue to Payment'}
                                </button>
                            </>
                        )}
                    </>
                )}

                {/* Add Address Form */}
                {showAddForm && (
                    <form onSubmit={handleAddSubmit} className="shipping-form">
                        <h3 style={{ marginBottom: '1rem', color: '#374151' }}>Add New Address</h3>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label" htmlFor="fullName">Full Name</label>
                                <input id="fullName" type="text" className="form-input" required value={formData.fullName} onChange={handleFormChange} />
                            </div>
                            <div className="form-group">
                                <label className="form-label" htmlFor="phoneNumber">Phone Number</label>
                                <input id="phoneNumber" type="tel" className="form-input" required value={formData.phoneNumber} onChange={handleFormChange} />
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="address">Address</label>
                            <input id="address" type="text" className="form-input" required value={formData.address} onChange={handleFormChange} placeholder="Street Address" />
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label" htmlFor="city">City</label>
                                <input id="city" type="text" className="form-input" required value={formData.city} onChange={handleFormChange} />
                            </div>
                            <div className="form-group">
                                <label className="form-label" htmlFor="postalCode">Postal Code</label>
                                <input id="postalCode" type="text" className="form-input" required value={formData.postalCode} onChange={handleFormChange} />
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="country">Country</label>
                            <input id="country" type="text" className="form-input" required value={formData.country} onChange={handleFormChange} />
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                            <button type="submit" className="shipping-btn" style={{ marginTop: 0 }}>Save Address</button>
                            <button type="button" className="btn-secondary" onClick={() => setShowAddForm(false)}>Cancel</button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default ShippingPage;
