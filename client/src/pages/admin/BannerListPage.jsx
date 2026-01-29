import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const BannerListPage = () => {
    const navigate = useNavigate();
    const [banners, setBanners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    const fetchBanners = async () => {
        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` },
            };
            const { data } = await axios.get('/api/banners/admin', config);
            setBanners(data);
            setLoading(false);
        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
        } else {
            fetchBanners();
        }
    }, [navigate, userInfo]);

    const deleteHandler = async (id) => {
        if (window.confirm('Are you sure you want to delete this banner?')) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` },
                };
                await axios.delete(`/api/banners/${id}`, config);
                fetchBanners();
            } catch (err) {
                alert(err.message);
            }
        }
    };

    const toggleStatusHandler = async (id, currentStatus) => {
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`
                },
            };
            await axios.put(`/api/banners/${id}`, { isActive: !currentStatus }, config);
            fetchBanners();
        } catch (err) {
            alert(err.message);
        }
    };

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '100%' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>Banner Manager</h1>
                <Link to="/admin/banner/create" className="btn" style={{
                    backgroundColor: '#1f7231',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '0.5rem',
                    fontWeight: '600',
                    textDecoration: 'none'
                }}>
                    <i className="fas fa-plus"></i> Add Banner
                </Link>
            </div>

            {loading ? <div>Loading...</div> : error ? <div>{error}</div> : (
                <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '0.75rem', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>IMAGE</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>TITLE</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>TYPE</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>PRIORITY</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>STATUS</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b', textAlign: 'right' }}>ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {banners.map(banner => (
                                <tr key={banner._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '1rem' }}>
                                        <img src={banner.imageDesktop} alt={banner.title} style={{ width: '80px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                                    </td>
                                    <td style={{ padding: '1rem', fontWeight: '500' }}>{banner.title}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <span style={{
                                            textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: '600', padding: '0.25rem 0.5rem', borderRadius: '4px',
                                            backgroundColor: banner.type === 'hero' ? '#e0e7ff' : '#fef3c7',
                                            color: banner.type === 'hero' ? '#3730a3' : '#92400e'
                                        }}>
                                            {banner.type}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem' }}>{banner.priority || 0}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <button
                                            onClick={() => toggleStatusHandler(banner._id, banner.isActive)}
                                            style={{
                                                padding: '0.25rem 0.75rem', borderRadius: '999px', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: '600',
                                                backgroundColor: banner.isActive ? '#dcfce7' : '#fee2e2',
                                                color: banner.isActive ? '#166534' : '#991b1b'
                                            }}
                                        >
                                            {banner.isActive ? 'Active' : 'Inactive'}
                                        </button>
                                    </td>
                                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                                        <Link to={`/admin/banner/${banner._id}/edit`} style={{ marginRight: '1rem', color: '#475569', textDecoration: 'none' }}>Edit</Link>
                                        <button onClick={() => deleteHandler(banner._id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>Delete</button>
                                    </td>
                                </tr>
                            ))}
                            {banners.length === 0 && <tr><td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No banners found.</td></tr>}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default BannerListPage;
