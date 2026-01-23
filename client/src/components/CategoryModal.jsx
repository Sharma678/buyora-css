import { useState, useEffect } from 'react';
import axios from 'axios';
import './CategoryModal.css';

const CategoryModal = ({ isOpen, onClose, category, refreshCategories }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    useEffect(() => {
        if (isOpen) {
            if (category) {
                setName(category.name || '');
                setDescription(category.description || '');
                setIsActive(category.isActive !== undefined ? category.isActive : true);
            } else {
                setName('');
                setDescription('');
                setIsActive(true);
            }
            setError('');
        }
    }, [isOpen, category]);

    const submitHandler = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const payload = {
                name,
                description,
                isActive
            };

            if (category) {
                // Update
                await axios.put(`/api/categories/${category._id}`, payload, config);
            } else {
                // Create
                await axios.post('/api/categories', payload, config);
            }

            setLoading(false);
            onClose();
            refreshCategories();
        } catch (err) {
            setLoading(false);
            setError(err.response?.data?.message || err.message);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="category-modal-overlay">
            <div className="category-modal-content">
                <div className="category-modal-header">
                    <h3 className="category-modal-title">
                        {category ? 'Edit Category' : 'Create Category'}
                    </h3>
                    <button className="category-modal-close" onClick={onClose}>
                        &times;
                    </button>
                </div>

                <div className="category-modal-body">
                    {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}
                    <form onSubmit={submitHandler}>
                        <div className="form-group">
                            <label className="form-label">Category Name</label>
                            <input
                                type="text"
                                className="form-input"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Description</label>
                            <textarea
                                className="form-textarea"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Status</label>
                            <div className="form-checkbox-group">
                                <input
                                    type="checkbox"
                                    className="form-checkbox"
                                    checked={isActive}
                                    onChange={(e) => setIsActive(e.target.checked)}
                                />
                                <span>Active</span>
                            </div>
                        </div>

                        {/* Hidden Submit for Enter Key if needed, but we have footer button */}
                    </form>
                </div>

                <div className="category-modal-footer">
                    <button className="btn-cancel" onClick={onClose}>
                        Cancel
                    </button>
                    <button
                        className="btn-submit"
                        onClick={submitHandler}
                        disabled={loading}
                    >
                        {loading ? 'Saving...' : (category ? 'Update Category' : 'Create Category')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CategoryModal;
