import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const GenericPage = () => {
    const { slug } = useParams();
    const [pageData, setPageData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchPage = async () => {
            try {
                setLoading(true);
                // Adjust endpoint to fetch by slug
                const { data } = await axios.get(`/api/content/slug/${slug}`);
                setPageData(data);
                setError(null);
            } catch (err) {
                console.error(err);
                setError(err.response?.data?.message || 'Page not found');
            }
            setLoading(false);
        };

        if (slug) {
            fetchPage();
        }
    }, [slug]);

    if (loading) return <div className="container" style={{ padding: '3rem', textAlign: 'center' }}>Loading...</div>;

    if (error) return (
        <div className="container" style={{ padding: '3rem', textAlign: 'center' }}>
            <h2>Page Not Found</h2>
            <p>The page you are looking for does not exist.</p>
        </div>
    );

    return (
        <div className="container" style={{ padding: '2rem 1rem', maxWidth: '800px', margin: '0 auto' }}>
            <h1 style={{ marginBottom: '1.5rem', fontSize: '2rem', textAlign: 'center' }}>{pageData.title}</h1>
            <div
                className="page-content"
                style={{ lineHeight: '1.6', color: '#333' }}
                dangerouslySetInnerHTML={{ __html: pageData.content }}
            />
        </div>
    );
};

export default GenericPage;
