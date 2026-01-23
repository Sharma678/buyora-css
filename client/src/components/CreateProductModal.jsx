import { useState, useEffect } from 'react';
import axios from 'axios';
import './CreateProductModal.css';

const CreateProductModal = ({ isOpen, onClose, onSuccess }) => {
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [brand, setBrand] = useState('');
    const [category, setCategory] = useState('');
    const [countInStock, setCountInStock] = useState('');
    const [description, setDescription] = useState('');
    const [image, setImage] = useState(''); // Main image
    const [images, setImages] = useState([]); // Multiple images

    // Upload state
    const [uploading, setUploading] = useState(false);

    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    // Reset form when opening
    useEffect(() => {
        if (isOpen) {
            setName('');
            setPrice('');
            setBrand('');
            setCategory('');
            setCountInStock('');
            setDescription('');
            setImage('');
            setImages([]);
            setUploading(false);
            fetchCategories();
        }
    }, [isOpen]);

    const fetchCategories = async () => {
        try {
            const { data } = await axios.get('/api/categories');
            setCategories(data);
        } catch (error) {
            console.error(error);
        }
    };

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
            // data is array of URLs

            // If main image is not set, set the first uploaded one as main
            if (!image && data.length > 0) {
                setImage(data[0]);
            }

            // Append to images list
            setImages(prev => [...prev, ...data]);
            setUploading(false);
        } catch (error) {
            console.error('Upload error:', error);
            setUploading(false);
            alert('Image upload failed');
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
        setLoading(true);
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            await axios.post(
                '/api/products',
                {
                    name,
                    price,
                    description,
                    image, // Main image
                    images, // All images
                    brand,
                    category,
                    countInStock,
                },
                config
            );

            setLoading(false);
            onSuccess();
            onClose();
        } catch (error) {
            setLoading(false);
            alert(error.response?.data?.message || error.message);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div className="modal-header">
                    <h2 className="modal-title">Create New Product</h2>
                    <button className="modal-close" onClick={onClose}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <form onSubmit={submitHandler}>
                    <div className="modal-body">
                        <div className="form-grid">
                            <div className="form-group full-width">
                                <label className="form-label">Product Name</label>
                                <input
                                    type="text"
                                    required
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
                                    required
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
                                    required
                                    className="form-input"
                                    placeholder="0"
                                    value={countInStock}
                                    onChange={(e) => setCountInStock(e.target.value)}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Category</label>
                                <select
                                    required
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
                                    required
                                    className="form-input"
                                    placeholder="Enter brand"
                                    value={brand}
                                    onChange={(e) => setBrand(e.target.value)}
                                />
                            </div>

                            <div className="form-group full-width">
                                <label className="form-label">Images</label>
                                <div className="file-upload-wrapper">
                                    <input
                                        type="file"
                                        multiple
                                        className="file-input"
                                        onChange={uploadFileHandler}
                                    />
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
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn-submit" disabled={loading || uploading}>
                            {loading ? 'Creating...' : 'Create Product'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateProductModal;
