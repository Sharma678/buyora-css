import { useState, useEffect } from 'react';
import axios from 'axios';
import '../CreateProductModal.css'; // Re-use styles

const DiscountModal = ({ isOpen, onClose, onSuccess, discountToEdit, defaultIsCoupon }) => {
    const [name, setName] = useState('');
    const [code, setCode] = useState('');
    const [type, setType] = useState('percentage');
    const [value, setValue] = useState('');
    const [minCartValue, setMinCartValue] = useState('');
    const [usageLimit, setUsageLimit] = useState('');
    const [appliesTo, setAppliesTo] = useState('all');
    const [targetIds, setTargetIds] = useState([]);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [isActive, setIsActive] = useState(true);

    const [loading, setLoading] = useState(false);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    // Determine mode
    const isCoupon = discountToEdit ? !!discountToEdit.code : defaultIsCoupon;

    useEffect(() => {
        if (isOpen) {
            // Fetch potential targets
            fetchData();

            if (discountToEdit) {
                setName(discountToEdit.name);
                setCode(discountToEdit.code || '');
                setType(discountToEdit.type);
                setValue(discountToEdit.value);
                setMinCartValue(discountToEdit.minCartValue || '');
                setUsageLimit(discountToEdit.usageLimit || '');
                setAppliesTo(discountToEdit.appliesTo);
                setTargetIds(discountToEdit.targetIds || []);
                setStartDate(discountToEdit.startDate.substring(0, 10)); // Format YYYY-MM-DD
                setEndDate(discountToEdit.endDate.substring(0, 10));
                setIsActive(discountToEdit.isActive);
            } else {
                // Reset
                setName('');
                setCode('');
                setType('percentage');
                setValue('');
                setMinCartValue('');
                setUsageLimit('');
                setAppliesTo('all');
                setTargetIds([]);
                setStartDate(new Date().toISOString().substring(0, 10));
                setEndDate(new Date(Date.now() + 30 * 86400000).toISOString().substring(0, 10));
                setIsActive(true);
            }
        }
    }, [isOpen, discountToEdit]);

    const fetchData = async () => {
        try {
            const [catRes, prodRes] = await Promise.all([
                axios.get('/api/categories'),
                // Fetch simple list of products for selection (admin route ideal, but public works for name/id)
                axios.get('/api/products?pageSize=1000')
            ]);
            setCategories(catRes.data);
            setProducts(prodRes.data.products);
        } catch (error) {
            console.error(error);
        }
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

            const promoData = {
                name,
                code: isCoupon ? code : null, // Ensure null if not coupon
                type,
                value,
                minCartValue: minCartValue ? Number(minCartValue) : 0,
                usageLimit: usageLimit ? Number(usageLimit) : 0,
                appliesTo,
                targetIds,
                startDate: new Date(startDate).toISOString(),
                endDate: new Date(endDate).toISOString(),
                isActive
            };

            if (discountToEdit) {
                await axios.put(`/api/promotions/${discountToEdit._id}`, promoData, config);
            } else {
                await axios.post('/api/promotions', promoData, config);
            }

            setLoading(false);
            onSuccess();
            onClose();
        } catch (error) {
            setLoading(false);
            alert(error.response?.data?.message || error.message);
        }
    };

    const handleTargetSelection = (e) => {
        const options = e.target.options;
        const selected = [];
        for (let i = 0; i < options.length; i++) {
            if (options[i].selected) {
                selected.push(options[i].value);
            }
        }
        setTargetIds(selected);
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: '600px' }}>
                <div className="modal-header">
                    <h2 className="modal-title">{discountToEdit ? 'Edit ' : 'Create '}{isCoupon ? 'Coupon' : 'Discount'}</h2>
                    <button className="modal-close" onClick={onClose}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <form onSubmit={submitHandler}>
                    <div className="modal-body">
                        <div className="form-group full-width">
                            <label className="form-label">Name</label>
                            <input type="text" className="form-input" required value={name} onChange={e => setName(e.target.value)} placeholder="Summer Sale" />
                        </div>

                        {isCoupon ? (
                            <div className="form-group">
                                <label className="form-label">Coupon Code <span style={{ color: 'red' }}>*</span></label>
                                <input type="text" className="form-input" required value={code} onChange={e => setCode(e.target.value)} placeholder="E.g. SUMMER20" />
                            </div>
                        ) : (
                            <div className="form-group">
                                <label className="form-label" style={{ opacity: 0.7 }}>Type</label>
                                <input type="text" className="form-input" disabled value="Auto-Applied Discount" style={{ opacity: 0.7, background: '#f1f5f9' }} />
                            </div>
                        )}

                        <div className="form-group">
                            <label className="form-label">Discount Type</label>
                            <select className="form-select" value={type} onChange={e => setType(e.target.value)}>
                                <option value="percentage">Percentage (%)</option>
                                <option value="fixed">Fixed Amount (₹)</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Value</label>
                            <input type="number" className="form-input" required value={value} onChange={e => setValue(e.target.value)} />
                        </div>

                        {isCoupon && (
                            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label className="form-label">Min Cart Value</label>
                                    <input type="number" className="form-input" value={minCartValue} onChange={e => setMinCartValue(e.target.value)} placeholder="0" />
                                </div>
                                <div>
                                    <label className="form-label">Usage Limit</label>
                                    <input type="number" className="form-input" value={usageLimit} onChange={e => setUsageLimit(e.target.value)} placeholder="Unlimited" />
                                </div>
                            </div>
                        )}

                        <div className="form-group full-width">
                            <label className="form-label">Applies To</label>
                            <select className="form-select" value={appliesTo} onChange={e => { setAppliesTo(e.target.value); setTargetIds([]); }}>
                                <option value="all">All Products</option>
                                <option value="category">Specific Categories</option>
                                <option value="product">Specific Products</option>
                            </select>
                        </div>

                        {appliesTo === 'category' && (
                            <div className="form-group full-width">
                                <label className="form-label">Select Categories (Hold Ctrl to select multiple)</label>
                                <select multiple className="form-select" style={{ height: '100px' }} value={targetIds} onChange={handleTargetSelection}>
                                    {categories.map(c => (
                                        <option key={c._id} value={c._id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {appliesTo === 'product' && (
                            <div className="form-group full-width">
                                <label className="form-label">Select Products (Hold Ctrl to select multiple)</label>
                                <select multiple className="form-select" style={{ height: '150px' }} value={targetIds} onChange={handleTargetSelection}>
                                    {products.map(p => (
                                        <option key={p._id} value={p._id}>{p.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="form-group">
                            <label className="form-label">Start Date</label>
                            <input type="date" className="form-input" required value={startDate} onChange={e => setStartDate(e.target.value)} />
                        </div>

                        <div className="form-group">
                            <label className="form-label">End Date</label>
                            <input type="date" className="form-input" required value={endDate} onChange={e => setEndDate(e.target.value)} />
                        </div>

                        <div className="form-group full-width">
                            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
                                Is Active
                            </label>
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn-submit" disabled={loading}>{loading ? 'Saving...' : 'Save Promotion'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default DiscountModal;
