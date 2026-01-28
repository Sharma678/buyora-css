import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { formatPrice } from '../utils/formatters';
import { calculateProductPrice } from '../utils/promotionUtils';

const PlaceOrderPage = () => {
    const navigate = useNavigate();
    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    // Main Data State
    const [cartItems, setCartItems] = useState(JSON.parse(localStorage.getItem('cartItems')) || []);
    const [addresses, setAddresses] = useState([]);
    const [selectedAddressId, setSelectedAddressId] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState('COD');

    // UI State
    const [showAddAddress, setShowAddAddress] = useState(false);
    const [loading, setLoading] = useState(true);
    const [calculating, setCalculating] = useState(true);
    const [error, setError] = useState(null);
    const [orderLoading, setOrderLoading] = useState(false);

    // Form State (New Address)
    const [addressForm, setAddressForm] = useState({
        fullName: '', phoneNumber: '', address: '', city: '', postalCode: '', country: ''
    });

    // Promotions
    const [activePromotions, setActivePromotions] = useState([]);
    const [couponCode, setCouponCode] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState(JSON.parse(localStorage.getItem('appliedCoupon')));
    const [couponError, setCouponError] = useState('');
    const [couponLoading, setCouponLoading] = useState(false);

    const [isDeliverable, setIsDeliverable] = useState(true);
    const [deliveryError, setDeliveryError] = useState('');
    const [checkingLocation, setCheckingLocation] = useState(false);

    const [calculatedValues, setCalculatedValues] = useState({
        itemsPrice: 0, shippingPrice: 0, taxPrice: 0, totalPrice: 0, couponDiscount: 0, finalOrderItems: []
    });



    // Initial Load
    useEffect(() => {
        if (!userInfo) {
            navigate('/login?redirect=placeorder');
            return;
        }

        const initData = async () => {
            try {
                const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };

                // 1. Fetch Cart (Wait for this to ensure we have items before calc)
                const { data: cartData } = await axios.get('/api/cart', config);
                // If cart is empty on server, maybe fallback to local? usually server is authority.
                if (cartData && cartData.items) {
                    setCartItems(cartData.items);
                }

                // 2. Fetch Addresses
                const { data: addressData } = await axios.get('/api/users/profile/addresses', config);
                setAddresses(addressData);

                // Select default
                if (addressData.length > 0) {
                    const savedAddr = JSON.parse(localStorage.getItem('shippingAddress'));
                    // Try to match saved address with list, else pick first
                    // Simply defaulting to first is safer if saved is stale
                    setSelectedAddressId(addressData[0].id);
                } else {
                    setShowAddAddress(true);
                }

                // 3. Fetch Active Promotions
                const { data: promoData } = await axios.get('/api/promotions/active');
                setActivePromotions(promoData);

                setLoading(false);
            } catch (err) {
                console.error(err);
                setError("Failed to load user data");
                setLoading(false);
            }
        };
        initData();
    }, [userInfo, navigate]);

    // Calculate Prices Effect
    useEffect(() => {
        if (loading) return;
        setCalculating(true);

        const addDecimals = (num) => (Math.round(num * 100) / 100).toFixed(2);

        // 1. Calculate Per Item
        const finalOrderItems = cartItems.map(item => {
            const mockProduct = { _id: item.product, price: item.price, category: item.category };
            const discountInfo = calculateProductPrice(mockProduct, activePromotions);
            return {
                ...item,
                price: discountInfo.finalPrice,
                originalPrice: item.price,
                promoApplied: discountInfo.appliedPromo
            };
        });

        // 2. Subtotal
        const itemsPriceNum = finalOrderItems.reduce((acc, item) => acc + item.price * item.qty, 0);

        // 3. Shipping
        const shippingPriceNum = itemsPriceNum > 500 ? 0 : 50;

        // 4. Coupon
        let couponDiscountNum = 0;
        if (appliedCoupon) {
            if (appliedCoupon.type === 'percentage') {
                couponDiscountNum = itemsPriceNum * (appliedCoupon.value / 100);
            } else {
                couponDiscountNum = Number(appliedCoupon.value);
            }
        }

        // 5. Tax
        const taxableAmount = Math.max(0, itemsPriceNum - couponDiscountNum);
        const taxPriceNum = taxableAmount * 0.18; // 18% GST

        const totalNum = taxableAmount + shippingPriceNum + taxPriceNum;

        setCalculatedValues({
            itemsPrice: addDecimals(itemsPriceNum),
            shippingPrice: addDecimals(shippingPriceNum),
            taxPrice: addDecimals(taxPriceNum),
            couponDiscount: addDecimals(couponDiscountNum),
            totalPrice: addDecimals(totalNum),
            finalOrderItems
        });
        setCalculating(false);
    }, [cartItems, activePromotions, appliedCoupon, loading]);


    useEffect(() => {
        if (!selectedAddressId || addresses.length === 0) {
            setIsDeliverable(true); // Don't block 'No Address' because we want to encourage adding one, but place order will check selectedAddressId anyway
            setDeliveryError('');
            return;
        }

        const runCheck = async () => {
            const selectedAddr = addresses.find(a => a.id === selectedAddressId);
            if (!selectedAddr || !selectedAddr.postalCode) {
                setIsDeliverable(false);
                setDeliveryError("Please select a valid address with postal code");
                return;
            }

            setCheckingLocation(true);
            try {
                // If the user's postal code is missing or empty, handle it
                const postalCode = selectedAddr.postalCode.toString().trim();
                const { data } = await axios.get(`/api/locations/check/${postalCode}`);
                if (data.deliverable) {
                    setIsDeliverable(true);
                    setDeliveryError('');
                } else {
                    setIsDeliverable(false);
                    setDeliveryError(data.message || 'Delivery currently unavailable for this location.');
                }
            } catch (err) {
                setIsDeliverable(false);
                setDeliveryError(err.response?.data?.message || 'Delivery currently unavailable for this location.');
            } finally {
                setCheckingLocation(false);
            }
        };

        runCheck();
    }, [selectedAddressId, addresses]);


    // Handlers
    const handleAddressSubmit = async (e) => {
        e.preventDefault();
        try {
            const config = { headers: { Authorization: `Bearer ${userInfo.token}` } };
            const { data } = await axios.post('/api/users/profile/addresses', addressForm, config);

            // Re-fetch or locally add
            // Re-fetching is cleaner
            const { data: newAddresses } = await axios.get('/api/users/profile/addresses', config);
            setAddresses(newAddresses);
            // Select the new one (usually last)
            if (newAddresses.length > 0) setSelectedAddressId(newAddresses[newAddresses.length - 1].id);

            setShowAddAddress(false);
            setAddressForm({ fullName: '', phoneNumber: '', address: '', city: '', postalCode: '', country: '' });
        } catch (err) {
            alert(err.response?.data?.message || "Failed to add address");
        }
    };

    const placeOrderHandler = async () => {
        if (!selectedAddressId) {
            alert("Please select a shipping address");
            return;
        }

        setOrderLoading(true);

        try {
            // Find full address object
            const selectedAddr = addresses.find(a => a.id === selectedAddressId);
            if (!selectedAddr) throw new Error("Invalid address selected");

            // Optional: Pincode Check again here? Or assume valid if allowed to select.

            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            const { itemsPrice, shippingPrice, taxPrice, totalPrice, finalOrderItems } = calculatedValues;

            const payload = {
                orderItems: finalOrderItems,
                shippingAddress: {
                    address: selectedAddr.address,
                    city: selectedAddr.city,
                    postalCode: selectedAddr.postalCode,
                    country: selectedAddr.country
                    // Backend Schema might want more fields? Map correctly.
                },
                paymentMethod,
                itemsPrice,
                shippingPrice,
                taxPrice,
                totalPrice,
            };

            if (appliedCoupon) {
                payload.couponCode = appliedCoupon.code;
            }

            const { data } = await axios.post('/api/orders', payload, config);

            // Cleanup
            localStorage.removeItem('cartItems');
            localStorage.removeItem('appliedCoupon');
            navigate(`/order/${data._id}`);

        } catch (err) {
            setError(err.response?.data?.message || err.message);
            setOrderLoading(false);
        }
    };

    const applyCouponHandler = async () => {
        if (!couponCode.trim()) return;
        setCouponLoading(true);
        setCouponError('');
        try {
            // Calculate current subtotal to send to backend for validation
            const currentCalculatedItems = cartItems.map(item => {
                const mockProduct = { _id: item.product, price: item.price, category: item.category };
                const discountInfo = calculateProductPrice(mockProduct, activePromotions);
                return {
                    ...item,
                    price: discountInfo.finalPrice,
                    finalPrice: discountInfo.finalPrice
                };
            });
            const currentSubtotal = currentCalculatedItems.reduce((acc, item) => acc + item.qty * item.price, 0);

            const { data } = await axios.post('/api/promotions/validate', {
                code: couponCode,
                cartTotal: currentSubtotal,
                cartItems: currentCalculatedItems
            });
            setAppliedCoupon(data);
            localStorage.setItem('appliedCoupon', JSON.stringify(data));
            setCouponLoading(false);
            setCouponCode('');
        } catch (err) {
            setCouponError(err.response?.data?.message || 'Invalid coupon');
            setAppliedCoupon(null);
            localStorage.removeItem('appliedCoupon');
            setCouponLoading(false);
        }
    };

    const removeCouponHandler = () => {
        setAppliedCoupon(null);
        setCouponCode('');
        setCouponError('');
        localStorage.removeItem('appliedCoupon');
    };

    if (loading) return <div className="container" style={{ padding: '2rem' }}>Loading checkout...</div>;

    const { itemsPrice, shippingPrice, taxPrice, totalPrice, couponDiscount, finalOrderItems } = calculatedValues;

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <h1 style={{ marginBottom: '2rem', fontSize: '2rem', fontWeight: '800' }}>Checkout</h1>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
                {/* LEFT COLUMN: Input Sections */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                    {/* 1. SHIPPING ADDRESS */}
                    <div className="card">
                        <h2 style={{ marginBottom: '1rem', borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>1. Shipping Address</h2>

                        {!showAddAddress ? (
                            <div>
                                {addresses.length === 0 ? (
                                    <p>No addresses found. Please add one.</p>
                                ) : (
                                    <div style={{ display: 'grid', gap: '1rem' }}>
                                        {addresses.map(addr => (
                                            <div
                                                key={addr.id}
                                                onClick={() => setSelectedAddressId(addr.id)}
                                                style={{
                                                    border: selectedAddressId === addr.id ? '2px solid #7c3aed' : '1px solid #e2e8f0',
                                                    borderRadius: '0.5rem',
                                                    padding: '1rem',
                                                    cursor: 'pointer',
                                                    backgroundColor: selectedAddressId === addr.id ? '#f5f3ff' : 'white',
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center'
                                                }}
                                            >
                                                <div>
                                                    <div style={{ fontWeight: 'bold' }}>{addr.fullName} <span style={{ fontWeight: 'normal', fontSize: '0.9rem', color: '#666' }}>({addr.phoneNumber})</span></div>
                                                    <div style={{ color: '#4b5563', fontSize: '0.95rem' }}>
                                                        {addr.address}, {addr.city}, {addr.postalCode}, {addr.country}
                                                    </div>
                                                </div>
                                                {selectedAddressId === addr.id && <div style={{ color: '#7c3aed', fontWeight: 'bold' }}>Selected</div>}
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <button
                                    className="btn-secondary"
                                    style={{ marginTop: '1rem' }}
                                    onClick={() => setShowAddAddress(true)}
                                >
                                    + Add New Address
                                </button>
                            </div>
                        ) : (
                            // Add Address Form
                            <form onSubmit={handleAddressSubmit}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Full Name</label>
                                        <input type="text" required className="form-input" value={addressForm.fullName} onChange={e => setAddressForm({ ...addressForm, fullName: e.target.value })} />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Phone</label>
                                        <input type="tel" required className="form-input" value={addressForm.phoneNumber} onChange={e => setAddressForm({ ...addressForm, phoneNumber: e.target.value })} />
                                    </div>
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Address</label>
                                    <input type="text" required className="form-input" placeholder="Street Address, Flat No" value={addressForm.address} onChange={e => setAddressForm({ ...addressForm, address: e.target.value })} />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>City</label>
                                        <input type="text" required className="form-input" value={addressForm.city} onChange={e => setAddressForm({ ...addressForm, city: e.target.value })} />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Postal Code</label>
                                        <input type="text" required className="form-input" value={addressForm.postalCode} onChange={e => setAddressForm({ ...addressForm, postalCode: e.target.value })} />
                                    </div>
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Country</label>
                                    <input type="text" required className="form-input" value={addressForm.country} onChange={e => setAddressForm({ ...addressForm, country: e.target.value })} />
                                </div>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>Save Address</button>
                                    <button type="button" className="btn-secondary" onClick={() => setShowAddAddress(false)} style={{ padding: '0.5rem 1rem' }}>Cancel</button>
                                </div>
                            </form>
                        )}
                    </div>

                    {/* 2. PAYMENT */}
                    <div className="card">
                        <h2 style={{ marginBottom: '1rem', borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>2. Payment Method</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <label className={`payment-option ${paymentMethod === 'COD' ? 'selected' : ''}`} style={{
                                padding: '1rem', border: paymentMethod === 'COD' ? '2px solid #7c3aed' : '1px solid #e2e8f0', borderRadius: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center'
                            }}>
                                <input type="radio" name="payment" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
                                <span style={{ marginLeft: '0.75rem', fontWeight: '500' }}>Cash on Delivery</span>
                            </label>
                            <label className={`payment-option ${paymentMethod === 'Online' ? 'selected' : ''}`} style={{
                                padding: '1rem', border: paymentMethod === 'Online' ? '2px solid #7c3aed' : '1px solid #e2e8f0', borderRadius: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center'
                            }}>
                                <input type="radio" name="payment" value="Online" checked={paymentMethod === 'Online'} onChange={() => setPaymentMethod('Online')} />
                                <span style={{ marginLeft: '0.75rem', fontWeight: '500' }}>Online Payment (Credit/Debit Card)</span>
                            </label>
                        </div>
                    </div>

                    {/* 3. REVIEW ITEMS */}
                    <div className="card">
                        <h2 style={{ marginBottom: '1rem', borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>3. Review Items</h2>
                        {finalOrderItems.map((item, index) => (
                            <div key={index} style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #f8f8f8', padding: '0.75rem 0' }}>
                                <img src={item.image} alt={item.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '4px', marginRight: '1rem' }} />
                                <div style={{ flexGrow: 1 }}>
                                    <Link to={`/product/${item.product}`} style={{ textDecoration: 'none', color: '#1f2937', fontWeight: '600' }}>{item.name}</Link>
                                    <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                                        {item.promoApplied && <span style={{ color: '#16a34a' }}>Promo: {item.promoApplied.name}</span>}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontWeight: '600' }}>{formatPrice(item.price * item.qty)}</div>
                                    <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>{item.qty} x {formatPrice(item.price)}</div>
                                    {item.originalPrice !== item.price && (
                                        <div style={{ textDecoration: 'line-through', color: '#9ca3af', fontSize: '0.8rem' }}>{formatPrice(item.originalPrice)}</div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                </div>

                {/* RIGHT COLUMN: Summary */}
                <div>
                    <div className="card" style={{ position: 'sticky', top: '100px' }}>
                        <h2 style={{ marginBottom: '1rem' }}>Order Summary</h2>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                            <span style={{ color: '#4b5563' }}>Items</span>
                            <span>{formatPrice(itemsPrice)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                            <span style={{ color: '#4b5563' }}>Shipping</span>
                            <span>{formatPrice(shippingPrice)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
                            <span style={{ color: '#4b5563' }}>Tax (18% GST)</span>
                            <span>{formatPrice(taxPrice)}</span>
                        </div>

                        {/* Coupon Section */}
                        <div className="coupon-section" style={{ margin: '1rem 0', padding: '1rem 0', borderTop: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9' }}>
                            {!appliedCoupon ? (
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <input
                                        type="text"
                                        placeholder="Promo Code"
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                        style={{ flex: 1, padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '0.375rem' }}
                                    />
                                    <button onClick={applyCouponHandler} disabled={couponLoading} style={{ padding: '0.5rem 1rem', background: '#0f172a', color: 'white', border: 'none', borderRadius: '0.375rem', cursor: 'pointer' }}>
                                        {couponLoading ? '...' : 'Apply'}
                                    </button>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#dcfce7', padding: '0.5rem', borderRadius: '0.375rem', color: '#166534', fontSize: '0.9rem' }}>
                                    <span style={{ fontWeight: '600' }}>Code: {appliedCoupon.code}</span>
                                    <button onClick={removeCouponHandler} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
                                </div>
                            )}
                            {couponError && <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.5rem' }}>{couponError}</div>}
                        </div>

                        {Number(couponDiscount) > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.95rem', color: '#16a34a', fontWeight: '600' }}>
                                <span>Discount</span>
                                <span>- {formatPrice(couponDiscount)}</span>
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #eee', fontWeight: '800', fontSize: '1.25rem' }}>
                            <span>Total</span>
                            <span>{formatPrice(totalPrice)}</span>
                        </div>

                        {error && <div style={{ marginTop: '1rem', padding: '0.75rem', backgroundColor: '#fee2e2', color: '#dc2626', borderRadius: '0.375rem', fontSize: '0.9rem' }}>{error}</div>}

                        {deliveryError && (
                            <div style={{ marginTop: '1rem', padding: '0.75rem', backgroundColor: '#fee2e2', color: '#dc2626', borderRadius: '0.375rem', fontSize: '0.9rem' }}>
                                <strong>Delivery Unavailable:</strong> {deliveryError}
                            </div>
                        )}

                        <button
                            className="btn btn-primary"
                            style={{ width: '100%', marginTop: '1.5rem', padding: '1rem', fontSize: '1rem' }}
                            onClick={placeOrderHandler}
                            disabled={orderLoading || selectedAddressId === null || finalOrderItems.length === 0 || !isDeliverable || checkingLocation}
                        >
                            {checkingLocation ? 'Checking Location...' : (orderLoading ? 'Processing...' : 'Place Order')}
                        </button>

                        <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#6b7280', textAlign: 'center' }}>
                            By placing your order, you agree to our <Link to="/page/shipping-policy">Shipping Policy</Link> & <Link to="/page/return-policy">Refund Policy</Link>.
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default PlaceOrderPage;
