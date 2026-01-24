import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import logo from "../assets/logo.png";
import './Header.css';

const Logo = () => (
    <div className="header-logo">
        <img
            src={logo}
            alt="Buyora Logo"
            className="logo-img"
        />
        <span className="logo-text">Buyora</span>
    </div>
);

const LocationIcon = () => (
    <svg className="w-5 h-5 text-gray-500" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ width: '1.25rem', height: '1.25rem', color: '#6b7280' }}>
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="currentColor" />
        <circle cx="12" cy="9" r="2.5" fill="white" />
    </svg>
);

const CartIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: '1.5rem', height: '1.5rem' }}
    >
        <path
            d="M6.29977 5H21L19 12H7.37671M20 16H8L6 3H3M9 20C9 20.5523 8.55228 21 8 21C7.44772 21 7 20.5523 7 20C7 19.4477 7.44772 19 8 19C8.55228 19 9 19.4477 9 20ZM20 20C20 20.5523 19.5523 21 19 21C18.4477 21 18 20.5523 18 20C18 19.4477 18.4477 19 19 19C19.5523 19 20 19.4477 20 20Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const WishlistIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.5rem', height: '1.5rem' }}>
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
    </svg>
);

const ProfileIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" style={{ width: '1.5rem', height: '1.5rem' }}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="1.5" /></svg>
);

const DashboardIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1.5rem', height: '1.5rem' }}>
        <rect x="3" y="3" width="7" height="7"></rect>
        <rect x="14" y="3" width="7" height="7"></rect>
        <rect x="14" y="14" width="7" height="7"></rect>
        <rect x="3" y="14" width="7" height="7"></rect>
    </svg>
);



export default function Header() {
    const navigate = useNavigate();
    const userInfo = JSON.parse(localStorage.getItem('userInfo'));
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [showLocationModal, setShowLocationModal] = useState(false);

    // Address State
    const [addresses, setAddresses] = useState([]);
    const [loadingAddresses, setLoadingAddresses] = useState(false);
    const [selectedAddress, setSelectedAddress] = useState(null);

    // Guest Pincode State
    const [guestPincode, setGuestPincode] = useState('');
    const [guestPincodeError, setGuestPincodeError] = useState('');
    const [guestPincodeLoading, setGuestPincodeLoading] = useState(false);

    // Search States
    const [searchTerm, setSearchTerm] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);

    // Ref for search input
    const inputRef = useRef(null);

    // Initial load of address
    useEffect(() => {
        const savedAddress = localStorage.getItem('selectedAddress');
        if (savedAddress) {
            setSelectedAddress(JSON.parse(savedAddress));
        }
    }, []);

    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (searchTerm.trim().length > 1) {
                // Only fetch and show if input is focused (prevents reopening on click selection)
                if (document.activeElement === inputRef.current) {
                    try {
                        const { data } = await axios.get(`/api/products/suggestions?search=${searchTerm}`);
                        setSuggestions(data);
                        // Double check focus before showing
                        if (document.activeElement === inputRef.current) {
                            setShowSuggestions(true);
                        }
                    } catch (error) {
                        console.error("Error fetching suggestions", error);
                    }
                }
            } else {
                setSuggestions([]);
                setShowSuggestions(false);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm]);

    const handleInputChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleSuggestionClick = (term) => {
        setSearchTerm(term);
        setShowSuggestions(false);
        navigate(`/search?q=${term}`);
    };

    const handleLocationClick = async () => {
        setShowLocationModal(true);
        if (userInfo) {
            setLoadingAddresses(true);
            try {
                // Use UID if available, otherwise just handle empty
                const uid = userInfo.uid || userInfo._id;
                if (uid) {
                    const addressesRef = collection(db, 'users', uid, 'addresses');
                    const snapshot = await getDocs(addressesRef);
                    const addressList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    setAddresses(addressList);
                    // Default to first address if we have one and nothing selected
                    if (addressList.length > 0 && !selectedAddress) {
                        setSelectedAddress(addressList[0]);
                    }
                }
            } catch (error) {
                console.error("Error fetching addresses", error);
            }
            setLoadingAddresses(false);
        }
    };

    const logoutHandler = async () => {
        await signOut(auth);
        localStorage.removeItem('userInfo');
        setDropdownOpen(false);
        navigate('/login');
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchTerm.trim()) {
            navigate(`/search?q=${searchTerm}`);
            setShowSuggestions(false);
        }
    };

    const handleGuestPincodeSubmit = async () => {
        setGuestPincodeError('');
        if (!guestPincode || !/^\d{6}$/.test(guestPincode)) {
            setGuestPincodeError('Please enter a valid 6-digit pincode');
            return;
        }

        setGuestPincodeLoading(true);
        try {
            const { data } = await axios.get(`/api/locations/check/${guestPincode}`);

            if (data.deliverable) {
                const newAddress = {
                    city: data.city,
                    postalCode: guestPincode,
                    state: data.state,
                    country: 'India', // Default
                    isGuest: true
                };
                setSelectedAddress(newAddress);
                localStorage.setItem('selectedAddress', JSON.stringify(newAddress));
                setShowLocationModal(false);
                setGuestPincode('');
            } else {
                setGuestPincodeError('Delivery not available for this pincode');
            }
        } catch (error) {
            setGuestPincodeError(error.response?.data?.message || 'Error validating pincode');
        }
        setGuestPincodeLoading(false);
    };

    return (
        <header className="header-root">
            <div className="header-container">
                <nav className="header-nav">
                    {/* Left: Logo + Delivery */}
                    <div className="header-left">
                        <Link to="/" style={{ textDecoration: 'none' }}>
                            <Logo />
                        </Link>
                        <div className="delivery-info" onClick={handleLocationClick} style={{ cursor: 'pointer' }}>
                            <LocationIcon />
                            <div>
                                <div className="delivery-text">Deliver to</div>
                                <div className="delivery-location">
                                    {selectedAddress ? `${selectedAddress.city} ${selectedAddress.postalCode}` : 'Select Location'}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Center: Search */}
                    <div className="header-search-container">
                        <form onSubmit={handleSearch} className="search-form" style={{ position: 'relative' }}>
                            <div className="search-input-group">
                                <div className="search-icon-wrapper">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="search-icon-svg">
                                        <circle cx="11" cy="11" r="8"></circle>
                                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                    </svg>
                                </div>
                                <input
                                    ref={inputRef}
                                    type="text"
                                    name="search"
                                    value={searchTerm}
                                    onChange={handleInputChange}
                                    onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                    placeholder="Search for products..."
                                    className="search-input-field"
                                    autoComplete="off"
                                />
                                <button type="submit" className="search-submit-btn">
                                    Search
                                </button>
                            </div>
                            {showSuggestions && suggestions.length > 0 && (
                                <div className="suggestions-dropdown">
                                    {suggestions.map((s, idx) => (
                                        <div key={idx} className="suggestion-item" onClick={() => handleSuggestionClick(s)}>
                                            <svg xmlns="http://www.w3.org/2000/svg" className="suggestion-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                            </svg>
                                            {s}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </form>
                    </div>

                    {/* Right: icons with labels */}
                    <div className="header-actions">
                        <button
                            type="button"
                            className="header-action-btn"
                            onClick={() => navigate('/cart')}
                            aria-label="View cart"
                        >
                            <CartIcon />
                            <span className="action-label">Cart</span>
                        </button>

                        <button
                            type="button"
                            className="header-action-btn show-sm-flex"
                            onClick={() => navigate('/wishlist')}
                            aria-label="View wishlist"
                        >
                            <WishlistIcon />
                            <span className="action-label">Wishlist</span>
                        </button>

                        {/* Profile / Auth */}
                        {userInfo ? (
                            <div className="dropdown-container">
                                <button
                                    type="button"
                                    aria-label="Profile"
                                    className="header-action-btn"
                                    onClick={() => setDropdownOpen(!dropdownOpen)}
                                >
                                    <ProfileIcon />
                                    <span className="action-label">Profile</span>
                                </button>
                                {dropdownOpen && (
                                    <div className="dropdown-menu show" onMouseLeave={() => setDropdownOpen(false)}>
                                        <button
                                            className="dropdown-item"
                                            onClick={() => {
                                                navigate('/profile');
                                                setDropdownOpen(false);
                                            }}
                                        >
                                            Profile
                                        </button>
                                        <button
                                            className="dropdown-item"
                                            onClick={() => {
                                                logoutHandler();
                                                setDropdownOpen(false);
                                            }}
                                        >
                                            Logout
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <button
                                type="button"
                                aria-label="Sign In"
                                className="header-action-btn"
                                onClick={() => navigate('/login')}
                            >
                                <ProfileIcon />
                                <span className="action-label">Sign In</span>
                            </button>
                        )}

                        {userInfo && userInfo.isAdmin && (
                            <button
                                type="button"
                                className="header-action-btn"
                                onClick={() => navigate('/admin/dashboard')}
                            >
                                <DashboardIcon />
                                <span className="action-label">Admin</span>
                            </button>
                        )}

                    </div>
                </nav>
            </div>

            {showLocationModal && (
                <div className="modal-overlay" onClick={() => setShowLocationModal(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <span className="modal-title">Choose your location</span>
                            <button className="close-btn" onClick={() => setShowLocationModal(false)}>&times;</button>
                        </div>
                        <div className="modal-body">
                            {!userInfo ? (
                                <>
                                    <p className="modal-body-text">Select a delivery location to see product availability and delivery options</p>
                                    <button className="signin-btn" onClick={() => { navigate('/login'); setShowLocationModal(false); }}>Sign in to see your addresses</button>
                                    <div className="separator">or enter an Indian pincode</div>
                                    <div className="pincode-input-group">
                                        <input
                                            type="text"
                                            className="pincode-input"
                                            placeholder="Apply Pincode"
                                            maxLength={6}
                                            value={guestPincode}
                                            onChange={(e) => setGuestPincode(e.target.value.replace(/\D/g, ''))}
                                            onKeyPress={(e) => e.key === 'Enter' && handleGuestPincodeSubmit()}
                                        />
                                        <button className="apply-btn" onClick={handleGuestPincodeSubmit} disabled={guestPincodeLoading}>
                                            {guestPincodeLoading ? 'Checking...' : 'Apply'}
                                        </button>
                                    </div>
                                    {guestPincodeError && <p style={{ color: 'red', fontSize: '0.85rem', marginTop: '0.5rem' }}>{guestPincodeError}</p>}
                                </>
                            ) : (
                                <>
                                    {loadingAddresses ? <p>Loading addresses...</p> : (
                                        addresses.length > 0 ? (
                                            <div className="address-list">
                                                {addresses.map((addr, idx) => (
                                                    <div key={idx} className="address-item" onClick={() => {
                                                        setSelectedAddress(addr);
                                                        setShowLocationModal(false);
                                                    }}>
                                                        <strong>{addr.name || 'My Address'}</strong><br />
                                                        {addr.address}, {addr.city} - {addr.postalCode}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div style={{ textAlign: 'center' }}>
                                                <p style={{ marginBottom: '1rem' }}>No saved addresses found.</p>
                                                <button className="apply-btn" onClick={() => { navigate('/profile'); setShowLocationModal(false); }}>Add Address</button>
                                            </div>
                                        )
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}
