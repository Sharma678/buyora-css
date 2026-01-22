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
    const [content, setContent] = useState('{}'); // JSON string for flexibility
    const [slug, setSlug] = useState('');

    // UI state for specific type editing could be better, but for now JSON string is simplest "CMS"
    // Ideally we switch fields based on type.

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    useEffect(() => {
        const fetchSection = async () => {
            try {
                const { data } = await axios.get(`/api/content/sections/${id}`);
                setTitle(data.title);
                setType(data.type);
                setOrder(data.order);
                setIsActive(data.isActive);
                setSlug(data.slug || '');
                if (data.type === 'page') {
                    setContent(data.content); // Keep as string HTML
                } else {
                    setContent(JSON.stringify(data.content, null, 2));
                }
                setLoading(false);
            } catch (err) {
                setError(err.message);
                setLoading(false);
            }
        };

        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
        } else {
            fetchSection();
        }
    }, [id, navigate, userInfo]);

    const submitHandler = async (e) => {
        e.preventDefault();
        try {
            let parsedContent;
            if (type === 'page') {
                parsedContent = content; // Send raw HTML string
            } else {
                try {
                    parsedContent = JSON.parse(content);
                } catch (e) {
                    alert('Invalid JSON in content field');
                    return;
                }
            }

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
                    slug,
                    content: parsedContent
                },
                config
            );

            navigate('/admin/content');
        } catch (error) {
            alert(error.response?.data?.message || error.message);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (error) return <div>{error}</div>;

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <Link to="/admin/content" className="btn btn-light" style={{ marginBottom: '1rem' }}>Go Back</Link>
            <h1>Edit Content Section</h1>
            <div className="card" style={{ maxWidth: '800px' }}>
                <form onSubmit={submitHandler}>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Title</label>
                        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Type</label>
                        <select value={type} onChange={(e) => setType(e.target.value)} style={{ width: '100%', padding: '0.5rem' }}>
                            <option value="hero_slider">Hero Slider</option>
                            <option value="product_grid">Product Grid</option>
                            <option value="feature_block">Feature Block</option>
                            <option value="page">Page (Generic)</option>
                        </select>
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Slug (For Pages, e.g., 'privacy-policy')</label>
                        <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} placeholder="privacy-policy" />
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Order</label>
                        <input type="number" value={order} onChange={(e) => setOrder(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>

                    {type === 'page' ? (
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block' }}>HTML Content</label>
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', height: '400px' }}
                                placeholder="<p>Enter HTML content here...</p>"
                            ></textarea>
                            <small>Use simple HTML tags like &lt;p&gt;, &lt;h2&gt;, &lt;ul&gt;, etc.</small>
                        </div>
                    ) : (
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block' }}>Content (JSON)</label>
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', height: '200px', fontFamily: 'monospace' }}
                            ></textarea>
                            <small style={{ color: '#666' }}>
                                For <b>hero_slider</b>: {`{ "slides": [{ "image": "url", "title": "...", "link": "..." }] }`}<br />
                                For <b>product_grid</b>: {`{ "category": "electronics", "limit": 4 }`}
                            </small>
                        </div>
                    )}

                    <div style={{ marginBottom: '1rem' }}>
                        <label>
                            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
                        </label>
                    </div>

                    <button type="submit" className="btn btn-primary">Update</button>
                </form>
            </div>
        </div>
    );
};

export default ContentEditPage;
