import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Papa from 'papaparse';
import axios from 'axios';

const BulkUploadPage = () => {
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [previewData, setPreviewData] = useState([]);
    const [categories, setCategories] = useState([]);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    useEffect(() => {
        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
            return;
        }

        const fetchCategories = async () => {
            const { data } = await axios.get('/api/categories');
            setCategories(data);
        };
        fetchCategories();
    }, [userInfo, navigate]);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        setFile(selectedFile);
        if (selectedFile) {
            Papa.parse(selectedFile, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => {
                    setPreviewData(results.data);
                },
                error: (err) => {
                    setError('Error parsing CSV: ' + err.message);
                }
            });
        }
    };

    const handleUpload = async () => {
        if (previewData.length === 0) return;
        setLoading(true);
        setError(null);

        try {
            // Map category names to IDs if provided as names in CSV
            const processedData = previewData.map(p => {
                let categoryId = p.category;
                const catFound = categories.find(c => c.name.toLowerCase() === (p.category || '').toLowerCase());
                if (catFound) categoryId = catFound._id;

                return {
                    ...p,
                    price: Number(p.price) || 0,
                    countInStock: Number(p.countInStock) || 0,
                    category: categoryId
                };
            });

            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`
                }
            };

            await axios.post('/api/products/bulk', { products: processedData }, config);
            alert('Bulk upload successful!');
            navigate('/admin/products');
        } catch (err) {
            setError(err.response?.data?.message || err.message);
            setLoading(false);
        }
    };

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <Link to="/admin/products" className="btn btn-light" style={{ marginBottom: '1rem' }}>Go Back</Link>
            <h1>Bulk Upload Products</h1>
            <p>Upload a CSV file with headers: <code>name, price, image, brand, category, countInStock, description</code></p>

            <div className="card" style={{ marginBottom: '2rem' }}>
                <input type="file" accept=".csv" onChange={handleFileChange} />
                {previewData.length > 0 && (
                    <button
                        className="btn btn-primary"
                        style={{ marginLeft: '1rem' }}
                        onClick={handleUpload}
                        disabled={loading}
                    >
                        {loading ? 'Committing...' : `Commit ${previewData.length} Products`}
                    </button>
                )}
            </div>

            {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}

            {previewData.length > 0 && (
                <div className="card">
                    <h2>Preview</h2>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid #ddd', textAlign: 'left' }}>
                                <th style={{ padding: '0.5rem' }}>Name</th>
                                <th style={{ padding: '0.5rem' }}>Price</th>
                                <th style={{ padding: '0.5rem' }}>Category</th>
                                <th style={{ padding: '0.5rem' }}>Stock</th>
                            </tr>
                        </thead>
                        <tbody>
                            {previewData.slice(0, 10).map((p, i) => (
                                <tr key={i} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '0.5rem' }}>{p.name}</td>
                                    <td style={{ padding: '0.5rem' }}>${p.price}</td>
                                    <td style={{ padding: '0.5rem' }}>{p.category}</td>
                                    <td style={{ padding: '0.5rem' }}>{p.countInStock}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {previewData.length > 10 && <p style={{ textAlign: 'center', marginTop: '1rem' }}>... and {previewData.length - 10} more</p>}
                </div>
            )}
        </div>
    );
};

export default BulkUploadPage;
