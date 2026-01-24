import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import DiscountModal from '../../components/admin/DiscountModal'; // Ensure path correct

const DiscountListPage = () => {
    const location = useLocation();
    const isCouponPage = location.pathname.includes('coupons');

    const [promotions, setPromotions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [promoToEdit, setPromoToEdit] = useState(null);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    const fetchPromotions = async () => {
        try {
            const config = {
                headers: { Authorization: `Bearer ${userInfo.token}` }
            };
            const { data } = await axios.get('/api/promotions', config);
            setPromotions(data);
            setLoading(false);
        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPromotions();
    }, []);

    const deleteHandler = async (id) => {
        if (window.confirm('Delete this promotion?')) {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                await axios.delete(`/api/promotions/${id}`, config);
                fetchPromotions();
            } catch (err) {
                alert(err.message);
            }
        }
    };

    const openCreate = () => {
        setPromoToEdit(null);
        setIsModalOpen(true);
    };

    const openEdit = (promo) => {
        setPromoToEdit(promo);
        setIsModalOpen(true);
    };

    // Filter based on page context
    const filteredPromotions = promotions.filter(p => {
        return isCouponPage ? !!p.code : !p.code;
    });

    if (loading) return <div style={{ padding: '2rem', color: '#64748b' }}>Loading promotions...</div>;

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#0f172a' }}>
                    {isCouponPage ? 'Coupon Management' : 'Discount Management'}
                </h1>
                <button onClick={openCreate} className="btn" style={{
                    backgroundColor: '#7c3aed',
                    color: 'white',
                    border: 'none',
                    padding: '0.6rem 1rem',
                    borderRadius: '0.5rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                }}>
                    <i className="fas fa-plus"></i> Create New {isCouponPage ? 'Coupon' : 'Discount'}
                </button>
            </div>

            <div style={{ backgroundColor: 'white', border: '1px solid #e2e8f0', borderRadius: '0.75rem', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Name</th>
                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Code</th>
                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Discount</th>
                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Target</th>
                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Validity</th>
                            <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Status</th>
                            <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredPromotions.map(promo => (
                            <tr key={promo._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '1rem', fontWeight: '500', color: '#0f172a' }}>{promo.name}</td>
                                <td style={{ padding: '1rem', color: '#475569' }}>
                                    {promo.code ? <span style={{ fontFamily: 'monospace', background: '#e0e7ff', color: '#4338ca', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>{promo.code}</span> : <span style={{ fontStyle: 'italic', color: '#94a3b8' }}>Auto-Applied</span>}
                                </td>
                                <td style={{ padding: '1rem', color: '#10b981', fontWeight: '600' }}>
                                    {promo.type === 'percentage' ? `${promo.value}%` : `₹${promo.value}`}
                                </td>
                                <td style={{ padding: '1rem', color: '#475569', textTransform: 'capitalize' }}>{promo.appliesTo}</td>
                                <td style={{ padding: '1rem', color: '#475569', fontSize: '0.85rem' }}>
                                    {new Date(promo.startDate).toLocaleDateString()} - <br />
                                    {new Date(promo.endDate).toLocaleDateString()}
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={{
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '9999px',
                                        fontSize: '0.75rem',
                                        fontWeight: '600',
                                        backgroundColor: promo.isActive ? '#dcfce7' : '#fee2e2',
                                        color: promo.isActive ? '#166534' : '#991b1b'
                                    }}>
                                        {promo.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td style={{ padding: '1rem', textAlign: 'right' }}>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                        <button onClick={() => openEdit(promo)} style={{ border: '1px solid #e2e8f0', background: 'white', padding: '0.4rem 0.8rem', borderRadius: '0.375rem', cursor: 'pointer', color: '#475569' }}>Edit</button>
                                        <button onClick={() => deleteHandler(promo._id)} style={{ border: '1px solid #fecaca', background: '#fee2e2', padding: '0.4rem 0.8rem', borderRadius: '0.375rem', cursor: 'pointer', color: '#ef4444' }}>Delete</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredPromotions.length === 0 && <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No {isCouponPage ? 'coupons' : 'discounts'} found.</div>}
            </div>

            <DiscountModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={fetchPromotions}
                discountToEdit={promoToEdit}
                defaultIsCoupon={isCouponPage}
            />
        </div>
    );
};

export default DiscountListPage;
