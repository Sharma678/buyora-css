import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import './GenericPage.css';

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

    if (loading) return <div className="generic-page-container" style={{ textAlign: 'center' }}>Loading...</div>;

    if (error) return (
        <div className="generic-page-container" style={{ textAlign: 'center' }}>
            <h2>Page Not Found</h2>
            <p>The page you are looking for does not exist.</p>
        </div>
    );

    return (
        <div className="generic-page-container">
            <h1 className="generic-page-title">{pageData.title}</h1>
            <div
                className="page-content"
                dangerouslySetInnerHTML={{ __html: pageData.content }}
            />
        </div>
    );
};

export default GenericPage;
