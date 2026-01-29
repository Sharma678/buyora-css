import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useParams, useNavigate } from 'react-router-dom';

const ContentEditPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [title, setTitle] = useState('');
    const [type, setType] = useState('hero_slider');
    const [order, setOrder] = useState(0);
    const [isActive, setIsActive] = useState(true);
    const [content, setContent] = useState({});
    // content is now an object in state, not string. We convert to/from JSON only if raw edit.

    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    useEffect(() => {
        const fetchData = async () => {
            try {
                const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };

                // Fetch Section
                const { data: sectionData } = await axios.get(`/api/content/sections/${id}`, config);
                setTitle(sectionData.title);
                setType(sectionData.type);
                setOrder(sectionData.order);
                setIsActive(sectionData.isActive);
                setContent(sectionData.content || {});

                // Fetch Categories for selection
                const { data: catData } = await axios.get('/api/categories'); // Public endpoint usually fine
                setCategories(catData);

                setLoading(false);
            } catch (err) {
                setError(err.message);
                setLoading(false);
            }
        };

        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
        } else {
            fetchData();
        }
    }, [id, navigate, userInfo]);

    const submitHandler = async (e) => {
        e.preventDefault();
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            await axios.put(
                `/api/content/sections/${id}`,
                {
                    title,
                    type,
                    order,
                    isActive,
                    content // Send object directly
                },
                config
            );

            navigate('/admin/content');
        } catch (error) {
            alert(error.response?.data?.message || error.message);
        }
    };

    const handleContentChange = (key, value) => {
        setContent(prev => ({ ...prev, [key]: value }));
    };

    const renderEditor = () => {
        switch (type) {
            case 'hero_slider':
            case 'banner_promo':
            case 'banner_offer':
                return (
                    <div style={{ padding: '1rem', backgroundColor: '#e0e7ff', borderRadius: '0.5rem', color: '#247129' }}>
                        <p style={{ margin: 0 }}>
                            <i className="fas fa-info-circle"></i> This section automatically displays active banners of type <b>{type}</b>.
                            <br />
                            Manage the images and links in the <Link to="/admin/banners" style={{ fontWeight: 'bold' }}>Banner Manager</Link>.
                        </p>
                    </div>
                );

            case 'category_grid':
                return (
                    <div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Source Mode</label>
                            <select
                                value={content.source || 'auto'}
                                onChange={(e) => handleContentChange('source', e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                            >
                                <option value="auto">Auto: All Active Categories</option>
                                <option value="manual">Manual Selection</option>
                            </select>
                        </div>
                        {content.source === 'manual' && (
                            <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #e2e8f0', padding: '0.5rem', borderRadius: '4px' }}>
                                {categories.map(cat => (
                                    <label key={cat._id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer' }}>
                                        <input
                                            type="checkbox"
                                            checked={content.categoryIds?.includes(cat._id) || false}
                                            onChange={(e) => {
                                                const currentIds = content.categoryIds || [];
                                                if (e.target.checked) {
                                                    handleContentChange('categoryIds', [...currentIds, cat._id]);
                                                } else {
                                                    handleContentChange('categoryIds', currentIds.filter(id => id !== cat._id));
                                                }
                                            }}
                                        />
                                        {cat.name}
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>
                );

            case 'product_carousel':
            case 'product_grid':
                return (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Sort By</label>
                            <select
                                value={content.sort || 'newest'}
                                onChange={(e) => handleContentChange('sort', e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                            >
                                <option value="newest">Newest Arrivals</option>
                                <option value="price_asc">Price: Low to High</option>
                                <option value="price_desc">Price: High to Low</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Item Limit</label>
                            <input
                                type="number"
                                value={content.limit || 8}
                                onChange={(e) => handleContentChange('limit', Number(e.target.value))}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                            />
                        </div>
                    </div>
                );

            case 'newsletter':
                return (
                    <div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Subtitle / Text</label>
                            <input
                                type="text"
                                value={content.text || ''}
                                onChange={(e) => handleContentChange('text', e.target.value)}
                                placeholder="Subscribe to get the latest offers..."
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                            />
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Input Placeholder</label>
                            <input
                                type="text"
                                value={content.placeholder || ''}
                                onChange={(e) => handleContentChange('placeholder', e.target.value)}
                                placeholder="Enter your email address"
                                style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                            />
                        </div>
                    </div>
                );

            case 'feature_block':
            default:
                return (
                    <div>
                        <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Text Content</label>
                        <textarea
                            value={content.text || ''}
                            onChange={(e) => handleContentChange('text', e.target.value)}
                            style={{ width: '100%', padding: '0.5rem', height: '150px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                            placeholder="Enter text..."
                        ></textarea>
                    </div>
                );
        }
    };

    if (loading) return <div>Loading...</div>;
    if (error) return <div>{error}</div>;

    return (
        <div className="container" style={{ padding: '2rem 2rem', maxWidth: '800px' }}>
            <Link to="/admin/content" className="btn btn-light" style={{ marginBottom: '1rem', display: 'inline-block', textDecoration: 'none', color: '#64748b' }}>&larr; Back to Manager</Link>
            <h1 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '2rem', color: '#0f172a' }}>Configure Section</h1>

            <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                <form onSubmit={submitHandler}>
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#334155' }}>Section Title</label>
                        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#334155' }}>Section Type</label>
                        <select value={type} onChange={(e) => setType(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}>
                            <option value="hero_slider">Hero Banner</option>
                            <option value="category_grid">Category Showcase</option>
                            <option value="banner_promo">Promotional Banner</option>
                            <option value="product_carousel">Featured Products</option>
                            <option value="banner_offer">Offer Strip</option>
                            <option value="newsletter">Newsletter Signup</option>
                            <option value="feature_block">Text Block</option>
                        </select>
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', color: '#334155' }}>Display Order</label>
                        <input type="number" value={order} onChange={(e) => setOrder(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                    </div>

                    <div style={{ marginBottom: '2rem', padding: '1.5rem', backgroundColor: '#f8fafc', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
                        <h3 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Content Configuration</h3>
                        {renderEditor()}
                    </div>

                    <div style={{ marginBottom: '2rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} style={{ width: '20px', height: '20px' }} />
                            <span style={{ fontWeight: '600', color: '#334155' }}>Section Active</span>
                        </label>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontWeight: 'bold', fontSize: '1rem', backgroundColor: '#7c3aed', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}>Save Configuration</button>
                </form>
            </div>
        </div>
    );
};

export default ContentEditPage;
