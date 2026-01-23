import { useState, useEffect } from 'react';
import axios from 'axios';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

const SiteSettingsPage = () => {
    const [loading, setLoading] = useState(false);
    const [sections, setSections] = useState({
        'privacy-policy': { title: 'Privacy Policy', content: '' },
        'shipping-policy': { title: 'Shipping Policy', content: '' },
        'return-policy': { title: 'Return & Refund Policy', content: '' },
        'terms-conditions': { title: 'Terms & Conditions', content: '' },
        'about-us': { title: 'About Us', content: '' },
    });
    const [activeSection, setActiveSection] = useState('privacy-policy');
    const [editContent, setEditContent] = useState('');
    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    // Quill modules
    const modules = {
        toolbar: [
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ 'list': 'ordered' }, { 'list': 'bullet' }],
            [{ 'align': [] }],
            ['link'],
            ['clean']
        ]
    };

    useEffect(() => {
        fetchContent();
    }, []);

    // Sync editor content when active section or sections state changes
    useEffect(() => {
        setEditContent(sections[activeSection]?.content || '');
    }, [activeSection, sections]);

    const fetchContent = async () => {
        try {
            setLoading(true);
            const { data } = await axios.get('/api/content/all');
            const newSections = { ...sections };
            data.forEach(item => {
                if (newSections[item.slug]) {
                    newSections[item.slug] = { ...newSections[item.slug], content: item.content, _id: item._id };
                }
            });
            setSections(newSections);
            setEditContent(newSections[activeSection]?.content || '');
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    const handleTabClick = (slug) => {
        if (slug === activeSection) return;

        // Save current unsaved changes to local state
        setSections(prev => ({
            ...prev,
            [activeSection]: { ...prev[activeSection], content: editContent }
        }));

        setActiveSection(slug);
        // setEditContent handled by useEffect, but we can be explicit here too just in case
        // setEditContent(sections[slug].content || ''); 
    };

    const handleSave = async () => {
        try {
            setLoading(true);
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const current = sections[activeSection];
            const payload = {
                title: current.title,
                slug: activeSection,
                type: 'page',
                content: editContent,
                isActive: true
            };

            await axios.post('/api/content/page', payload, config);

            setSections(prev => ({
                ...prev,
                [activeSection]: { ...prev[activeSection], content: editContent }
            }));

            alert('Saved successfully!');
            setLoading(false);
        } catch (error) {
            alert(error.response?.data?.message || error.message);
            setLoading(false);
        }
    };

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '100%' }}>
            <h1 style={{ marginBottom: '2rem', fontSize: '1.75rem', color: '#0f172a' }}>Site Personalisation</h1>

            <div style={{
                display: 'flex', gap: '2rem', flexDirection: 'column',
                '@media(min-width: 768px)': { flexDirection: 'row' }
            }}>
                {/* Tabs */}
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                    {Object.entries(sections).map(([slug, data]) => (
                        <button
                            key={slug}
                            onClick={() => handleTabClick(slug)}
                            style={{
                                padding: '0.75rem 1.5rem',
                                backgroundColor: activeSection === slug ? '#7c3aed' : 'white',
                                color: activeSection === slug ? 'white' : '#475569',
                                border: '1px solid #e2e8f0',
                                borderRadius: '0.5rem',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                boxShadow: activeSection === slug ? '0 4px 6px -1px rgba(124, 58, 237, 0.3)' : 'none'
                            }}
                        >
                            {data.title}
                        </button>
                    ))}
                </div>

                {/* Editor */}
                <div style={{ flex: 1, backgroundColor: 'white', padding: '2rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                    <h2 style={{ marginTop: 0, marginBottom: '1rem', color: '#334155' }}>Edit: {sections[activeSection].title}</h2>
                    <div style={{ marginBottom: '4rem', height: '400px' }}>
                        <ReactQuill
                            key={activeSection}
                            theme="snow"
                            value={editContent}
                            onChange={setEditContent}
                            modules={modules}
                            style={{ height: '100%' }}
                        />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                        <button
                            onClick={handleSave}
                            disabled={loading}
                            style={{
                                padding: '0.75rem 2rem',
                                backgroundColor: '#7c3aed',
                                color: 'white',
                                border: 'none',
                                borderRadius: '0.5rem',
                                fontWeight: '600',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                opacity: loading ? 0.7 : 1
                            }}
                        >
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SiteSettingsPage;
