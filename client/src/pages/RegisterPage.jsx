import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from '../firebase';
import axios from 'axios';
import loginImg from '../assets/LoginPage.png';
import './RegisterPage.css';

const RegisterPage = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [agreedToTerms, setAgreedToTerms] = useState(false);
    const [error, setError] = useState(null);

    const location = useLocation();
    const navigate = useNavigate();

    const redirect = location.search ? location.search.split('=')[1] : '/';

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    useEffect(() => {
        if (userInfo) {
            navigate(redirect);
        }
    }, [navigate, userInfo, redirect]);

    const submitHandler = async (e) => {
        e.preventDefault();
        setError(null);

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (!agreedToTerms) {
            setError('Please agree to the Terms & Conditions');
            return;
        }

        try {
            // 1. Create user in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 2. Update profile with display name
            await updateProfile(user, { displayName: name });

            // 3. Create user document in Firestore via our backend
            const token = await user.getIdToken();
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                }
            };

            await axios.post('/api/users', { name, email, uid: user.uid }, config);

            // 4. Update local state
            const newUserInfo = {
                _id: user.uid,
                name: name,
                email: user.email,
                token: token,
                isAdmin: false
            };
            localStorage.setItem('userInfo', JSON.stringify(newUserInfo));
            navigate(redirect);
        } catch (err) {
            console.error(err);
            setError(err.message);
        }
    };

    return (
        <div className="register-page-root">
            {/* Left Side - Form */}
            <div className="register-form-container">
                <div style={{ maxWidth: '400px', width: '100%', margin: '0 auto' }}>
                    <h1 className="register-title">Create Account</h1>

                    {error && <div className="register-error">{error}</div>}

                    <form onSubmit={submitHandler}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="name">Full Name</label>
                            <input
                                id="name"
                                type="text"
                                className="form-input"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="email">Email Address</label>
                            <input
                                id="email"
                                type="email"
                                className="form-input"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="password">Password</label>
                            <input
                                id="password"
                                type="password"
                                className="form-input"
                                placeholder="Create a password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="confirmPassword">Confirm Password</label>
                            <input
                                id="confirmPassword"
                                type="password"
                                className="form-input"
                                placeholder="Confirm your password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <input
                                id="terms"
                                type="checkbox"
                                checked={agreedToTerms}
                                onChange={(e) => setAgreedToTerms(e.target.checked)}
                                style={{ width: '18px', height: '18px', cursor: 'pointer', margin: 0, marginRight: '8px' }}
                                required
                            />
                            <label htmlFor="terms" style={{ fontSize: '0.9rem', color: '#4b5563', cursor: 'pointer', margin: 0, lineHeight: '1' }}>
                                I agree to the <Link to="/page/terms-conditions" style={{ color: '#2563eb', textDecoration: 'none' }}>Terms & Conditions</Link>
                            </label>
                        </div>

                        <button type="submit" className="register-submit-btn">
                            Sign Up
                        </button>
                    </form>

                    <div className="register-footer">
                        Already have an account? <Link to={redirect ? `/login?redirect=${redirect}` : '/login'} className="register-link">Login here</Link>
                    </div>
                </div>
            </div>

            {/* Right Side - Image */}
            <div className="register-image-container">
                <img
                    src={loginImg}
                    alt="Register Feature"
                    className="register-hero-img"
                />
            </div>
        </div>
    );
};

export default RegisterPage;
