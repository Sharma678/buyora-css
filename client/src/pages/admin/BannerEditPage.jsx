import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useParams, useNavigate } from 'react-router-dom';

const BannerEditPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = id !== undefined;

    const [title, setTitle] = useState('');
    const [type, setType] = useState('hero');
    const [imageDesktop, setImageDesktop] = useState('');
    const [imageMobile, setImageMobile] = useState('');
    const [redirectUrl, setRedirectUrl] = useState('');
    const [buttonText, setButtonText] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [priority, setPriority] = useState(0);
    const [isActive, setIsActive] = useState(true);

    const [loading, setLoading] = useState(false);
    const [initLoading, setInitLoading] = useState(isEdit);
    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    useEffect(() => {
        if (isEdit) {
            const fetchBanner = async () => {
                try {
                    const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
                    const { data } = await axios.get(`/api/banners/${id}`, config);

                    setTitle(data.title);
                    setType(data.type);
                    setImageDesktop(data.imageDesktop);
                    setImageMobile(data.imageMobile);
                    setRedirectUrl(data.redirectUrl);
                    setButtonText(data.buttonText);
                    setStartDate(data.startDate ? data.startDate.split('T')[0] : '');
                    setEndDate(data.endDate ? data.endDate.split('T')[0] : '');
                    setPriority(data.priority);
                    setIsActive(data.isActive);
                    setInitLoading(false);
                } catch (error) {
                    console.error(error);
                    alert('Error fetching banner');
                    navigate('/admin/banners');
                }
            };
            fetchBanner();
        }
    }, [id, isEdit, userInfo, navigate]);

    const submitHandler = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const payload = {
                title, type, imageDesktop, imageMobile, redirectUrl, buttonText,
                startDate: startDate || null,
                endDate: endDate || null,
                priority, isActive
            };

            if (isEdit) {
                await axios.put(`/api/banners/${id}`, payload, config);
            } else {
                await axios.post('/api/banners', payload, config);
            }

            navigate('/admin/banners');
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message || 'Error saving banner');
            setLoading(false);
        }
    };

    if (initLoading) return <div className="container" style={{ padding: '2rem' }}>Loading...</div>;

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '800px' }}>
            <Link to="/admin/banners" className="btn" style={{ marginBottom: '1rem', display: 'inline-block', color: '#64748b', textDecoration: 'none' }}>
                &larr; Back to Banners
            </Link>

            <h1 style={{ marginBottom: '2rem', fontSize: '1.75rem', fontWeight: '800', color: '#0f172a' }}>
                {isEdit ? 'Edit Banner' : 'Create Banner'}
            </h1>

            <form onSubmit={submitHandler} style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>

                <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#334155' }}>Banner Title</label>
                    <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required
                        style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#334155' }}>Banner Type</label>
                        <select value={type} onChange={(e) => setType(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}>
                            <option value="hero">Hero Banner</option>
                            <option value="promotional">Promotional Banner</option>
                            <option value="offer">Offer Strip</option>
                        </select>
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#334155' }}>Priority Order</label>
                        <input type="number" value={priority} onChange={(e) => setPriority(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                    </div>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#334155' }}>Desktop Image URL</label>
                    <input type="text" value={imageDesktop} onChange={(e) => setImageDesktop(e.target.value)} required placeholder="https://..."
                        style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#334155' }}>Mobile Image URL (Optional)</label>
                    <input type="text" value={imageMobile} onChange={(e) => setImageMobile(e.target.value)} placeholder="https://..."
                        style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#334155' }}>Redirect URL</label>
                        <input type="text" value={redirectUrl} onChange={(e) => setRedirectUrl(e.target.value)} placeholder="/products/category..."
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#334155' }}>Button Text (Optional)</label>
                        <input type="text" value={buttonText} onChange={(e) => setButtonText(e.target.value)} placeholder="Shop Now"
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#334155' }}>Start Date</label>
                        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#334155' }}>End Date</label>
                        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                    </div>
                </div>

                <div style={{ marginBottom: '2rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} style={{ width: '20px', height: '20px' }} />
                        <span style={{ fontWeight: '600', color: '#334155' }}>Banner Active</span>
                    </label>
                </div>

                <button type="submit" disabled={loading} style={{
                    width: '100%', padding: '1rem', backgroundColor: '#7c3aed', color: 'white', border: 'none', borderRadius: '0.5rem',
                    fontWeight: '700', fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1
                }}>
                    {loading ? 'Saving...' : (isEdit ? 'Update Banner' : 'Create Banner')}
                </button>

            </form>
        </div>
    );
};

export default BannerEditPage;
