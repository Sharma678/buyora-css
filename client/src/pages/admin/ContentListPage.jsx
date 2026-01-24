import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const ContentListPage = () => {
    const navigate = useNavigate();
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isDirty, setIsDirty] = useState(false);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    const fetchSections = async () => {
        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            };
            const { data } = await axios.get('/api/content/admin/sections', config);
            // Sort by order just in case API didn't
            data.sort((a, b) => a.order - b.order);
            setSections(data);
            setLoading(false);
            setIsDirty(false);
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

    const moveSection = (index, direction) => {
        const newSections = [...sections];
        if (direction === 'up' && index > 0) {
            [newSections[index], newSections[index - 1]] = [newSections[index - 1], newSections[index]];
            setIsDirty(true);
            setSections(newSections);
        } else if (direction === 'down' && index < newSections.length - 1) {
            [newSections[index], newSections[index + 1]] = [newSections[index + 1], newSections[index]];
            setIsDirty(true);
            setSections(newSections);
        }
    };

    const toggleSection = (index) => {
        const newSections = [...sections];
        newSections[index].isActive = !newSections[index].isActive;
        setIsDirty(true);
        setSections(newSections);
    };

    const saveChanges = async () => {
        try {
            setLoading(true);
            const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };

            // Update all sections with their new order index and active status
            await Promise.all(sections.map((sec, idx) =>
                axios.put(`/api/content/sections/${sec._id}`, {
                    order: idx,
                    isActive: sec.isActive
                }, config)
            ));

            setIsDirty(false);
            fetchSections();
            alert('Layout saved successfully!');
        } catch (err) {
            alert(err.message);
            setLoading(false);
        }
    };

    const deleteHandler = async (id) => {
        if (window.confirm('Are you sure you want to delete this section?')) {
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
        // Default to a placeholder type, user configures in Edit
        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            };
            const { data } = await axios.post('/api/content/sections', {
                title: 'New Section',
                type: 'feature_block', // Default safe type
                content: { text: 'Placeholder content' },
                order: sections.length,
                isActive: false // Default inactive so it doesn't show up immediately
            }, config);
            navigate(`/admin/content/${data._id}/edit`);
        } catch (err) {
            alert(err.message);
        }
    };

    const getTypeLabel = (type) => {
        const map = {
            'hero_slider': 'Hero Banner',
            'product_grid': 'Product Grid',
            'feature_block': 'Feature Block',
            'banner_hero': 'Hero Banner (Linked)',
            'category_grid': 'Category Showcase',
            'banner_promo': 'Promotional Banner',
            'product_carousel': 'Featured Products',
            'banner_offer': 'Offer Strip',
            'newsletter': 'Newsletter Signup'
        };
        return map[type] || type;
    };

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>Home Page Manager</h1>
                    <p style={{ color: '#64748b', marginTop: '0.5rem' }}>Use arrows to reorder.</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    {isDirty && (
                        <button className="btn" onClick={saveChanges} style={{
                            backgroundColor: '#16a34a', color: 'white', fontWeight: '600', padding: '0.75rem 1.5rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer'
                        }}>
                            Save Changes
                        </button>
                    )}
                    <button className="btn" onClick={createHandler} style={{
                        backgroundColor: '#7c3aed', color: 'white', fontWeight: '600', padding: '0.75rem 1.5rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem'
                    }}>
                        <i className="fas fa-plus"></i> Add Section
                    </button>
                </div>
            </div>

            {loading ? <div style={{ padding: '2rem' }}>Loading layout...</div> : error ? <div style={{ color: 'red' }}>{error}</div> : (
                <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '0.75rem', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                                <th style={{ padding: '1rem', width: '80px', textAlign: 'center' }}>ORDER</th>
                                <th style={{ padding: '1rem' }}>SECTION TITLE</th>
                                <th style={{ padding: '1rem' }}>TYPE</th>
                                <th style={{ padding: '1rem' }}>STATUS</th>
                                <th style={{ padding: '1rem', textAlign: 'right' }}>ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sections.map((section, index) => (
                                <tr key={section._id} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: isDirty ? '#fff7ed' : 'white' }}>
                                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
                                            <button
                                                disabled={index === 0}
                                                onClick={() => moveSection(index, 'up')}
                                                style={{ border: 'none', background: 'none', cursor: index === 0 ? 'default' : 'pointer', color: index === 0 ? '#cbd5e1' : '#475569' }}
                                            >
                                                ▲
                                            </button>
                                            <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{index + 1}</span>
                                            <button
                                                disabled={index === sections.length - 1}
                                                onClick={() => moveSection(index, 'down')}
                                                style={{ border: 'none', background: 'none', cursor: index === sections.length - 1 ? 'default' : 'pointer', color: index === sections.length - 1 ? '#cbd5e1' : '#475569' }}
                                            >
                                                ▼
                                            </button>
                                        </div>
                                    </td>
                                    <td style={{ padding: '1rem', fontWeight: '600', color: '#334155' }}>{section.title}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <span style={{
                                            padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '600',
                                            backgroundColor: '#f1f5f9', color: '#475569', textTransform: 'uppercase'
                                        }}>
                                            {getTypeLabel(section.type)}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        <div
                                            onClick={() => toggleSection(index)}
                                            style={{
                                                width: '40px', height: '20px', backgroundColor: section.isActive ? '#10b981' : '#cbd5e1',
                                                borderRadius: '20px', position: 'relative', cursor: 'pointer', transition: 'background-color 0.2s'
                                            }}
                                        >
                                            <div style={{
                                                width: '16px', height: '16px', backgroundColor: 'white', borderRadius: '50%',
                                                position: 'absolute', top: '2px', left: section.isActive ? '22px' : '2px', transition: 'left 0.2s'
                                            }} />
                                        </div>
                                        <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem', display: 'block' }}>
                                            {section.isActive ? 'Visible' : 'Hidden'}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                                        <Link to={`/admin/content/${section._id}/edit`} className="btn" style={{
                                            marginRight: '0.5rem', backgroundColor: 'white', border: '1px solid #cbd5e1', color: '#475569',
                                            padding: '0.4rem 0.8rem', borderRadius: '0.4rem', textDecoration: 'none', fontSize: '0.9rem', fontWeight: '500'
                                        }}>
                                            Configure
                                        </Link>
                                        <button onClick={() => deleteHandler(section._id)} style={{
                                            backgroundColor: '#fee2e2', color: '#ef4444', border: 'none', padding: '0.4rem 0.8rem',
                                            borderRadius: '0.4rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '500'
                                        }}>
                                            Remove
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {sections.length === 0 && (
                                <tr>
                                    <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                                        Home page is empty. Add a section to get started.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default ContentListPage;
