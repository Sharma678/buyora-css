import { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const LocationBulkUploadPage = () => {
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [successMsg, setSuccessMsg] = useState(null);
    const [previewData, setPreviewData] = useState(null); // Array of parsed rows with validation

    // Get userInfo from local storage for auth token
    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
        setError(null);
        setSuccessMsg(null);
        setPreviewData(null); // Reset preview when file changes
    };

    const validateRow = (row) => {
        const errors = [];
        if (!row.pincode) {
            errors.push("Pincode is required");
        } else if (!/^\d{6}$/.test(row.pincode)) {
            errors.push("Pincode must be 6 digits");
        }

        if (!row.city) errors.push("City is required");
        if (!row.state) errors.push("State is required");
        if (!row.country) errors.push("Country is required");

        // Optional checks for logic
        if (row.deliveryCharge && isNaN(row.deliveryCharge)) errors.push("Delivery Charge must be a number");
        if (row.estimatedDays && isNaN(row.estimatedDays)) errors.push("Est. Days must be a number");

        return {
            isValid: errors.length === 0,
            errors: errors.join(', ')
        };
    };

    const processCSV = (text) => {
        const lines = text.split('\n');
        // Handle potential empty lines at end
        if (lines.length < 2) return [];

        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());

        const data = [];
        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;

            // Simple split by comma. Note: This doesn't handle commas inside quotes.
            const values = lines[i].split(',');

            const row = {};

            // Smart mapping based on headers
            if (headers.some(h => h.includes('pincode'))) {
                headers.forEach((header, index) => {
                    const val = values[index] ? values[index].trim() : '';
                    if (header.includes('pincode')) row.pincode = val;
                    else if (header.includes('city')) row.city = val;
                    else if (header.includes('state')) row.state = val;
                    else if (header.includes('country')) row.country = val;
                    else if (header.includes('charge')) row.deliveryCharge = val;
                    else if (header.includes('cod')) row.codAvailable = val.toLowerCase() === 'yes' || val.toLowerCase() === 'true';
                    else if (header.includes('day')) row.estimatedDays = val;
                    else if (header.includes('courier')) row.couriers = val;
                });
            } else {
                // Fallback to strict index mapping if headers look weird or missing standard names
                row.pincode = values[0]?.trim();
                row.city = values[1]?.trim();
                row.state = values[2]?.trim();
                row.country = values[3]?.trim();
                row.deliveryCharge = values[4]?.trim();
                row.codAvailable = values[5]?.trim().toLowerCase() === 'yes';
                row.estimatedDays = values[6]?.trim();
                row.couriers = values[7]?.trim();
            }

            // Defaults
            if (row.isDeliverable === undefined) row.isDeliverable = true;
            // Clean up Delivery Charge and Days to be numbers if present
            if (row.deliveryCharge) row.deliveryCharge = Number(row.deliveryCharge);
            if (row.estimatedDays) row.estimatedDays = Number(row.estimatedDays);

            // Validate
            const validation = validateRow(row);

            data.push({
                ...row,
                ...validation,
                id: i // unique key for list (using line number)
            });
        }
        return data;
    };

    const handlePreview = (e) => {
        e.preventDefault();
        if (!file) {
            setError('Please select a CSV file');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target.result;
            try {
                const parsed = processCSV(text);
                if (parsed.length === 0) {
                    setError("No data found in file or file is empty.");
                    return;
                }
                setPreviewData(parsed);
            } catch (err) {
                console.error(err);
                setError("Failed to parse CSV. Please check the file format.");
            }
        };
        reader.readAsText(file);
    };

    const handleUpload = async () => {
        const validRows = previewData.filter(r => r.isValid);

        if (validRows.length === 0) {
            setError("No valid rows to upload.");
            return;
        }

        setLoading(true);
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`
                }
            };

            // Send cleaned data (remove validation flags and id)
            const payload = validRows.map(({ isValid, errors, id, ...rest }) => rest);

            const { data } = await axios.post('/api/locations/bulk', payload, config);
            setSuccessMsg(data.message);
            setLoading(false);
            setPreviewData(null); // Clear preview on success
            setFile(null);
            // Optional: Don't navigate away immediately so user can see success message
            setTimeout(() => navigate('/admin/locations'), 2000);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Failed to upload');
            setLoading(false);
        }
    };

    const downloadTemplate = () => {
        const csvContent = "Pincode,City,State,Country,DeliveryCharge,COD,EstimatedDays,Couriers\n560001,Bangalore,Karnataka,India,50,Yes,3,BlueDart\n110001,New Delhi,Delhi,India,0,Yes,5,FedEx";
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'location_template.csv';
        a.click();
    };

    // Calculate Summary
    const validCount = previewData ? previewData.filter(r => r.isValid).length : 0;
    const invalidCount = previewData ? previewData.length - validCount : 0;

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: previewData ? '1200px' : '600px', transition: 'max-width 0.3s ease' }}>
            <Link to="/admin/locations" className="btn btn-light" style={{ marginBottom: '1rem', display: 'inline-block', textDecoration: 'none', color: '#64748b' }}>
                &larr; Back to Locations
            </Link>

            <h1 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '2rem', color: '#0f172a' }}>
                Bulk Upload Locations
            </h1>

            {error && <div style={{ color: '#b91c1c', marginBottom: '1rem', padding: '1rem', backgroundColor: '#fef2f2', borderRadius: '0.5rem', border: '1px solid #fecaca' }}>{error}</div>}
            {successMsg && <div style={{ color: '#15803d', marginBottom: '1rem', padding: '1rem', backgroundColor: '#dcfce7', borderRadius: '0.5rem', border: '1px solid #bbf7d0' }}>{successMsg}</div>}

            {!previewData ? (
                <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
                    <p style={{ marginBottom: '1.5rem', color: '#64748b' }}>
                        Upload a CSV file containing pincodes and delivery details.
                        <button onClick={downloadTemplate} style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline', marginLeft: '0.5rem' }}>
                            Download Template
                        </button>
                    </p>

                    <form onSubmit={handlePreview}>
                        <div style={{ marginBottom: '2rem', border: '2px dashed #cbd5e1', padding: '3rem', borderRadius: '0.5rem', textAlign: 'center', backgroundColor: '#f8fafc' }}>
                            <input
                                type="file"
                                accept=".csv"
                                onChange={handleFileChange}
                                style={{ display: 'block', margin: '0 auto' }}
                            />
                            <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#94a3b8' }}>Supported formats: .csv</p>
                        </div>

                        <button type="submit" className="btn" style={{
                            width: '100%', padding: '1rem', fontWeight: 'bold', fontSize: '1rem',
                            backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer',
                            display: 'flex', justifyContent: 'center', alignItems: 'center'
                        }}>
                            Preview & Validate
                        </button>
                    </form>
                </div>
            ) : (
                <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                            <h3 style={{ margin: 0, color: '#334155' }}>Preview Data</h3>
                            <div style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
                                <span style={{ color: '#16a34a', fontWeight: 'bold', marginRight: '1rem', backgroundColor: '#dcfce7', padding: '2px 8px', borderRadius: '12px' }}>✓ {validCount} Valid</span>
                                <span style={{ color: '#dc2626', fontWeight: 'bold', backgroundColor: '#fee2e2', padding: '2px 8px', borderRadius: '12px' }}>✕ {invalidCount} Invalid</span>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button onClick={() => setPreviewData(null)} style={{ padding: '0.75rem 1.5rem', border: '1px solid #cbd5e1', borderRadius: '0.5rem', background: 'white', cursor: 'pointer', color: '#475569', fontWeight: '600' }}>
                                Cancel
                            </button>
                            <button onClick={handleUpload} disabled={validCount === 0 || loading} style={{
                                padding: '0.75rem 1.5rem', backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '0.5rem',
                                cursor: validCount === 0 || loading ? 'not-allowed' : 'pointer', opacity: validCount === 0 || loading ? 0.7 : 1, fontWeight: 'bold'
                            }}>
                                {loading ? 'Uploading...' : `Upload ${validCount} Valid Rows`}
                            </button>
                        </div>
                    </div>

                    <div style={{ overflowX: 'auto', maxHeight: '500px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '0.5rem' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                            <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f8fafc', zIndex: 10 }}>
                                <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                    <th style={{ padding: '1rem' }}>Status</th>
                                    <th style={{ padding: '1rem' }}>Pincode</th>
                                    <th style={{ padding: '1rem' }}>City</th>
                                    <th style={{ padding: '1rem' }}>State</th>
                                    <th style={{ padding: '1rem' }}>COD</th>
                                    <th style={{ padding: '1rem' }}>Errors</th>
                                </tr>
                            </thead>
                            <tbody>
                                {previewData.map((row) => (
                                    <tr key={row.id} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: row.isValid ? 'white' : '#fff1f2' }}>
                                        <td style={{ padding: '1rem' }}>
                                            {row.isValid
                                                ? <span style={{ color: '#16a34a', fontSize: '1.2rem' }}>✓</span>
                                                : <span style={{ color: '#dc2626', fontSize: '1.2rem' }}>✕</span>
                                            }
                                        </td>
                                        <td style={{ padding: '1rem', fontFamily: 'monospace' }}>{row.pincode}</td>
                                        <td style={{ padding: '1rem' }}>{row.city}</td>
                                        <td style={{ padding: '1rem' }}>{row.state}</td>
                                        <td style={{ padding: '1rem' }}>{row.codAvailable ? 'Yes' : 'No'}</td>
                                        <td style={{ padding: '1rem', color: '#dc2626', maxWidth: '300px', fontWeight: '500' }}>{row.errors}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LocationBulkUploadPage;
