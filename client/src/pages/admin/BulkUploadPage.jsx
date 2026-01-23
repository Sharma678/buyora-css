import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Papa from 'papaparse';
import axios from 'axios';
import './BulkUploadPage.css';

const BulkUploadPage = () => {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);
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
            try {
                const { data } = await axios.get('/api/categories');
                setCategories(data);
            } catch (err) {
                console.error(err);
            }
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

    const triggerFileInput = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click();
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
        <div className="bulk-upload-container">
            <div className="upload-header">
                <div>
                    <Link to="/admin/products" className="btn-back">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: '1.25rem', height: '1.25rem' }}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                        </svg>
                        Back to Products
                    </Link>
                    <h1 className="upload-title">Bulk Upload Products</h1>
                    <p className="upload-subtitle">Upload a CSV file to import products in bulk. Required headers: <code>name, price, image, brand, category, countInStock, description</code></p>
                </div>
            </div>

            <div className="upload-card">
                <div className="file-drop-area" onClick={triggerFileInput}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="upload-icon">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                    </svg>
                    <span className="upload-label">{file ? file.name : "Click to select a CSV file"}</span>
                    <span className="upload-hint">{file ? `Parsed ${previewData.length} records` : "Supported format: .csv"}</span>
                </div>
                <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    className="file-input"
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                />

                {previewData.length > 0 && (
                    <div className="action-bar">
                        <button
                            className="btn-commit"
                            onClick={handleUpload}
                            disabled={loading}
                        >
                            {loading ? (
                                <>Uploading...</>
                            ) : (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: '1.25rem', height: '1.25rem' }}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                                    </svg>
                                    Commit {previewData.length} Products
                                </>
                            )}
                        </button>
                    </div>
                )}
            </div>

            {error && (
                <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '1rem', borderRadius: '0.5rem', marginBottom: '2rem', border: '1px solid #fca5a5' }}>
                    <strong>Error:</strong> {error}
                </div>
            )}

            {previewData.length > 0 && (
                <div className="upload-card">
                    <h2 className="preview-title">Preview Payload</h2>
                    <div className="table-container">
                        <table className="preview-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Price</th>
                                    <th>Category (Raw)</th>
                                    <th>Stock</th>
                                    <th>Brand</th>
                                </tr>
                            </thead>
                            <tbody>
                                {previewData.slice(0, 10).map((p, i) => (
                                    <tr key={i}>
                                        <td>{p.name}</td>
                                        <td>${p.price}</td>
                                        <td>{p.category}</td>
                                        <td>{p.countInStock}</td>
                                        <td>{p.brand}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {previewData.length > 10 && <div className="more-rows">... displaying 10 of {previewData.length} records</div>}
                    </div>
                </div>
            )}
        </div>
    );
};

export default BulkUploadPage;
