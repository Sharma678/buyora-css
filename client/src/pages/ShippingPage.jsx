import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ShippingPage = () => {
    const navigate = useNavigate();
    const storedAddress = JSON.parse(localStorage.getItem('shippingAddress')) || {};

    const [address, setAddress] = useState(storedAddress.address || '');
    const [city, setCity] = useState(storedAddress.city || '');
    const [postalCode, setPostalCode] = useState(storedAddress.postalCode || '');
    const [country, setCountry] = useState(storedAddress.country || '');

    const submitHandler = (e) => {
        e.preventDefault();
        localStorage.setItem('shippingAddress', JSON.stringify({ address, city, postalCode, country }));
        navigate('/payment');
    };

    return (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="card" style={{ width: '500px' }}>
                <h1>Shipping</h1>
                <form onSubmit={submitHandler}>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Address</label>
                        <input type="text" value={address} required onChange={(e) => setAddress(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>City</label>
                        <input type="text" value={city} required onChange={(e) => setCity(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Postal Code</label>
                        <input type="text" value={postalCode} required onChange={(e) => setPostalCode(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Country</label>
                        <input type="text" value={country} required onChange={(e) => setCountry(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>
                    <button type="submit" className="btn btn-primary">Continue</button>
                </form>
            </div>
        </div>
    );
};

export default ShippingPage;
