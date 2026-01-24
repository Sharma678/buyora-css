import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useParams, useNavigate } from 'react-router-dom';

const LocationEditPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [pincode, setPincode] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [country, setCountry] = useState('India');
    const [isDeliverable, setIsDeliverable] = useState(true);
    const [codAvailable, setCodAvailable] = useState(true);
    const [deliveryCharge, setDeliveryCharge] = useState(0);
    const [estimatedDays, setEstimatedDays] = useState(3);
    const [couriers, setCouriers] = useState(''); // Comma separated

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));
    const isEdit = id ? true : false;

    useEffect(() => {
        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
            return;
        }

        if (isEdit) {
            const fetchLocation = async () => {
                try {
                    setLoading(true);
                    const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
                    const { data } = await axios.get(`/api/locations/${id}`, config);

                    setPincode(data.pincode);
                    setCity(data.city);
                    setState(data.state);
                    setCountry(data.country);
                    setIsDeliverable(data.isDeliverable);
                    setCodAvailable(data.codAvailable);
                    setDeliveryCharge(data.deliveryCharge);
                    setEstimatedDays(data.estimatedDays);
                    setCouriers(data.couriers.join(', '));

                    setLoading(false);
                } catch (err) {
                    setError(err.message);
                    setLoading(false);
                }
            };
            fetchLocation();
        }
    }, [id, navigate, userInfo, isEdit]);

    const submitHandler = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`
                }
            };

            const locationData = {
                pincode,
                city,
                state,
                country,
                isDeliverable,
                codAvailable,
                deliveryCharge: Number(deliveryCharge),
                estimatedDays: Number(estimatedDays),
                couriers: couriers.split(',').map(c => c.trim()).filter(c => c)
            };

            if (isEdit) {
                await axios.put(`/api/locations/${id}`, locationData, config);
                alert('Location updated successfully');
            } else {
                await axios.post('/api/locations', locationData, config);
                alert('Location added successfully');
            }
            navigate('/admin/locations');

        } catch (err) {
            setError(err.response?.data?.message || err.message);
            setLoading(false);
        }
    };

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '800px' }}>
            <Link to="/admin/locations" className="btn btn-light" style={{ marginBottom: '1rem', display: 'inline-block', textDecoration: 'none', color: '#64748b' }}>
                &larr; Back to Locations
            </Link>

            <h1 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '2rem', color: '#0f172a' }}>
                {isEdit ? 'Edit Location' : 'Add New Location'}
            </h1>

            {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}

            <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                <form onSubmit={submitHandler}>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem' }}>Pincode <span style={{ color: 'red' }}>*</span></label>
                            <input type="text" value={pincode} onChange={(e) => setPincode(e.target.value)} required
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem' }}>City <span style={{ color: 'red' }}>*</span></label>
                            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} required
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem' }}>State <span style={{ color: 'red' }}>*</span></label>
                            <input type="text" value={state} onChange={(e) => setState(e.target.value)} required
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem' }}>Country</label>
                            <input type="text" value={country} onChange={(e) => setCountry(e.target.value)}
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem' }}>Delivery Charge (₹)</label>
                            <input type="number" value={deliveryCharge} onChange={(e) => setDeliveryCharge(e.target.value)}
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem' }}>Est. Delivery (Days)</label>
                            <input type="number" value={estimatedDays} onChange={(e) => setEstimatedDays(e.target.value)}
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                        </div>
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem' }}>Supported Couriers</label>
                        <input type="text" value={couriers} onChange={(e) => setCouriers(e.target.value)}
                            placeholder="BlueDart, FedEx, Delhivery"
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                        <small style={{ color: '#64748b' }}>Comma separated list of partners.</small>
                    </div>

                    <div style={{ display: 'flex', gap: '2rem', marginBottom: '2rem', padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '0.5rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                            <input type="checkbox" checked={isDeliverable} onChange={(e) => setIsDeliverable(e.target.checked)} style={{ width: '20px', height: '20px' }} />
                            <span style={{ fontWeight: '600' }}>Serviceable Area</span>
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                            <input type="checkbox" checked={codAvailable} onChange={(e) => setCodAvailable(e.target.checked)} style={{ width: '20px', height: '20px' }} />
                            <span style={{ fontWeight: '600' }}>COD Available</span>
                        </label>
                    </div>

                    <button type="submit" disabled={loading} className="btn" style={{
                        width: '100%', padding: '1rem', fontWeight: 'bold', fontSize: '1rem',
                        backgroundColor: '#7c3aed', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer',
                        opacity: loading ? 0.7 : 1
                    }}>
                        {loading ? 'Saving...' : (isEdit ? 'Update Location' : 'Add Location')}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default LocationEditPage;
