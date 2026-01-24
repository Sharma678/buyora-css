import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const LocationListPage = () => {
    const navigate = useNavigate();
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [keyword, setKeyword] = useState('');
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    const fetchLocations = async (search = '', p = 1) => {
        try {
            setLoading(true);
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` },
            };
            const { data } = await axios.get(`/api/locations?keyword=${search}&pageNumber=${p}`, config);
            setLocations(data.locations);
            setPages(data.pages);
            setPage(data.page);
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
            fetchLocations(keyword, page);
        }
    }, [navigate, userInfo, keyword, page]);

    const deleteHandler = async (id) => {
        if (window.confirm('Are you sure you want to delete this location?')) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` },
                };
                await axios.delete(`/api/locations/${id}`, config);
                fetchLocations(keyword, page);
            } catch (err) {
                alert(err.message);
            }
        }
    };

    const searchHandler = (e) => {
        e.preventDefault();
        fetchLocations(keyword, 1);
    };

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '100%' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>Deliverable Locations</h1>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <Link to="/admin/location/bulk" className="btn" style={{
                        backgroundColor: 'white',
                        color: '#334155',
                        border: '1px solid #cbd5e1',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.75rem 1.5rem',
                        borderRadius: '0.5rem',
                        fontWeight: '600',
                        textDecoration: 'none'
                    }}>
                        <i className="fas fa-file-csv"></i> Bulk Upload
                    </Link>
                    <Link to="/admin/location/create" className="btn" style={{
                        backgroundColor: 'var(--primary-color)',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.75rem 1.5rem',
                        borderRadius: '0.5rem',
                        fontWeight: '600',
                        textDecoration: 'none'
                    }}>
                        <i className="fas fa-plus"></i> Add Location
                    </Link>
                </div>
            </div>

            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem' }}>
                <form onSubmit={searchHandler} style={{ display: 'flex', gap: '0.5rem', flex: 1, maxWidth: '500px' }}>
                    <input
                        type="text"
                        placeholder="Search Pincode, City or State..."
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        style={{ flex: 1, padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}
                    />
                    <button type="submit" className="btn" style={{ backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '0.5rem', padding: '0 1.5rem', fontWeight: '600' }}>
                        Search
                    </button>
                </form>
            </div>

            {loading ? <div>Loading...</div> : error ? <div>{error}</div> : (
                <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '0.75rem', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>PINCODE</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>CITY</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>STATE</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>COD</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b' }}>STATUS</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', color: '#64748b', textAlign: 'right' }}>ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {locations.map(loc => (
                                <tr key={loc._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '1rem', fontWeight: '600' }}>{loc.pincode}</td>
                                    <td style={{ padding: '1rem' }}>{loc.city}</td>
                                    <td style={{ padding: '1rem' }}>{loc.state}</td>
                                    <td style={{ padding: '1rem' }}>
                                        {loc.codAvailable ? (
                                            <span style={{ color: '#166534', backgroundColor: '#dcfce7', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>Yes</span>
                                        ) : (
                                            <span style={{ color: '#991b1b', backgroundColor: '#fee2e2', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>No</span>
                                        )}
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        {loc.isDeliverable ? (
                                            <span style={{ color: '#15803d', fontWeight: '600' }}>Serviceable</span>
                                        ) : (
                                            <span style={{ color: '#b91c1c', fontWeight: '600' }}>Non-Serviceable</span>
                                        )}
                                    </td>
                                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                                        <Link to={`/admin/location/${loc._id}/edit`} style={{ marginRight: '1rem', color: '#475569', textDecoration: 'none' }}>Edit</Link>
                                        <button onClick={() => deleteHandler(loc._id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>Delete</button>
                                    </td>
                                </tr>
                            ))}
                            {locations.length === 0 && <tr><td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No locations found.</td></tr>}
                        </tbody>
                    </table>
                </div>
            )}
            {pages > 1 && (
                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                    {[...Array(pages).keys()].map(x => (
                        <button
                            key={x + 1}
                            onClick={() => setPage(x + 1)}
                            style={{
                                padding: '0.5rem 1rem',
                                border: '1px solid #cbd5e1',
                                backgroundColor: x + 1 === page ? 'var(--primary-color)' : 'white',
                                color: x + 1 === page ? 'white' : '#334155',
                                borderRadius: '0.25rem',
                                cursor: 'pointer'
                            }}
                        >
                            {x + 1}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default LocationListPage;
