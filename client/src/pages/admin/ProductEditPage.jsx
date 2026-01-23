import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useParams, useNavigate } from 'react-router-dom';
import './ProductEditPage.css';

const ProductEditPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [price, setPrice] = useState(0);
    const [image, setImage] = useState('');
    const [images, setImages] = useState([]); // Multiple images
    const [brand, setBrand] = useState('');
    const [category, setCategory] = useState('');
    const [countInStock, setCountInStock] = useState(0);
    const [description, setDescription] = useState('');

    // Additional data
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [uploading, setUploading] = useState(false);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch categories
                const { data: categoriesData } = await axios.get('/api/categories');
                setCategories(categoriesData);

                // Fetch Product
                const { data: product } = await axios.get(`/api/products/${id}`);

                setName(product.name);
                setPrice(product.price);
                setImage(product.image);
                setImages(product.images || [product.image]); // Fill images if exists, else fallback
                setBrand(product.brand);
                setCategory(product.category?._id || product.category); // Handle populated or not
                setCountInStock(product.countInStock);
                setDescription(product.description);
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

    const uploadFileHandler = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        const formData = new FormData();
        files.forEach(file => {
            formData.append('images', file);
        });
        setUploading(true);

        try {
            const config = {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const { data } = await axios.post('/api/upload', formData, config);
            // data is array of urls
            setImages(prev => [...prev, ...data]);
            if (!image && data.length > 0) setImage(data[0]);

            setUploading(false);
        } catch (error) {
            console.error(error);
            setUploading(false);
            alert('Upload failed');
        }
    };

    const removeImage = (indexToRemove) => {
        const urlToRemove = images[indexToRemove];
        const newImages = images.filter((_, index) => index !== indexToRemove);
        setImages(newImages);

        // If we removed the main image, update it to the next available or empty
        if (image === urlToRemove) {
            setImage(newImages.length > 0 ? newImages[0] : '');
        }
    };

    const setMainImage = (url) => {
        setImage(url);
    };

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
                `/api/products/${id}`,
                {
                    name,
                    price,
                    description,
                    image,
                    images,
                    brand,
                    category,
                    countInStock,
                },
                config
            );

            navigate('/admin/products');
        } catch (error) {
            alert(error.response?.data?.message || error.message);
        }
    };

    if (loading) return <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading Product Details...</div>;
    if (error) return <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>{error}</div>;

    return (
        <div className="product-edit-container">
            <div className="edit-header">
                <Link to="/admin/products" className="btn-back">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: '1.25rem', height: '1.25rem' }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                    </svg>
                    Back to Products
                </Link>
                <h1 className="edit-title">Edit Product</h1>
            </div>

            <div className="edit-card">
                <form onSubmit={submitHandler}>
                    <div className="form-grid">
                        <div className="form-group full-width">
                            <label className="form-label">Product Name</label>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Enter product name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Price (₹)</label>
                            <input
                                type="number"
                                className="form-input"
                                placeholder="0.00"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Count In Stock</label>
                            <input
                                type="number"
                                className="form-input"
                                placeholder="0"
                                value={countInStock}
                                onChange={(e) => setCountInStock(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Category</label>
                            <select
                                className="form-select"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                            >
                                <option value="">Select Category</option>
                                {categories.map(c => (
                                    <option key={c._id} value={c._id}>{c.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Brand</label>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Enter brand name"
                                value={brand}
                                onChange={(e) => setBrand(e.target.value)}
                            />
                        </div>

                        <div className="form-group full-width">
                            <label className="form-label">Images</label>
                            <div className="file-upload-wrapper">
                                <input type="file" multiple className="file-input" onChange={uploadFileHandler} />
                                {uploading && <div className="upload-status">Uploading images...</div>}
                            </div>
                            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                                {images.map((img, index) => (
                                    <div key={index} style={{ position: 'relative', width: '80px', height: '80px', border: image === img ? '2px solid #7c3aed' : '1px solid #e2e8f0', borderRadius: '0.5rem', overflow: 'hidden' }}>
                                        <img
                                            src={img}
                                            alt=""
                                            style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                                            onClick={() => setMainImage(img)}
                                            title="Click to set as main image"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeImage(index)}
                                            style={{
                                                position: 'absolute', top: 2, right: 2,
                                                background: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none',
                                                borderRadius: '50%', width: '18px', height: '18px',
                                                fontSize: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                                            }}
                                        >✕</button>
                                    </div>
                                ))}
                            </div>
                            {image && <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.5rem' }}>Main Image Selected: {image.split('/').pop().split('?')[0]}</div>}
                        </div>

                        <div className="form-group full-width">
                            <label className="form-label">Description</label>
                            <textarea
                                className="form-textarea"
                                placeholder="Enter product description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            ></textarea>
                        </div>
                    </div>

                    <div className="form-actions">
                        <Link to="/admin/products" className="btn-cancel">Cancel</Link>
                        <button type="submit" className="btn-submit">Update Product</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProductEditPage;
