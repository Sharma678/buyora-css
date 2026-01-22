import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const ContentListPage = () => {
    const navigate = useNavigate();
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    const fetchSections = async () => {
        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            };
            const { data } = await axios.get('/api/content/admin/sections', config);
            setSections(data);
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
            fetchSections();
        }
    }, [navigate, userInfo]);

    const deleteHandler = async (id) => {
        if (window.confirm('Are you sure?')) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                await axios.delete(`/api/content/sections/${id}`, config);
                fetchSections();
            } catch (err) {
                alert(err.message);
            }
        }
    };

    const createHandler = async () => {
        if (window.confirm('Create new section?')) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                const { data } = await axios.post('/api/content/sections', {
                    title: 'New Section',
                    type: 'hero_slider',
                    content: {},
                    order: sections.length + 1
                }, config);
                navigate(`/admin/content/${data._id}/edit`);
            } catch (err) {
                alert(err.message);
            }
        }
    };

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1>Content Management</h1>
                <button className="btn btn-primary" onClick={createHandler}>
                    <i className="fas fa-plus"></i> Add Section
                </button>
            </div>

            {loading ? <div>Loading...</div> : error ? <div>{error}</div> : (
                <table style={{ width: '100%', marginTop: '1rem', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid #ddd', textAlign: 'left' }}>
                            <th style={{ padding: '0.5rem' }}>ORDER</th>
                            <th style={{ padding: '0.5rem' }}>TITLE</th>
                            <th style={{ padding: '0.5rem' }}>TYPE</th>
                            <th style={{ padding: '0.5rem' }}>ACTIVE</th>
                            <th style={{ padding: '0.5rem' }}>ACTIONS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sections.map(section => (
                            <tr key={section._id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '0.5rem' }}>{section.order}</td>
                                <td style={{ padding: '0.5rem' }}>{section.title}</td>
                                <td style={{ padding: '0.5rem' }}>
                                    {section.type}
                                    {section.slug && <span style={{ display: 'block', fontSize: '0.8rem', color: '#666' }}>({section.slug})</span>}
                                </td>
                                <td style={{ padding: '0.5rem' }}>{section.isActive ? 'Yes' : 'No'}</td>
                                <td style={{ padding: '0.5rem' }}>
                                    <Link to={`/admin/content/${section._id}/edit`} className="btn" style={{ marginRight: '0.5rem', backgroundColor: '#e2e8f0' }}>
                                        Edit
                                    </Link>
                                    <button className="btn" style={{ color: 'red' }} onClick={() => deleteHandler(section._id)}>
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default ContentListPage;
