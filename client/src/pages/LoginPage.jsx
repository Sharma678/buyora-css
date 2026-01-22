import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from '../firebase';
import axios from 'axios';
import loginImg from '../assets/LoginPage.png';
import './LoginPage.css';

const LoginPage = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);

    const location = useLocation();
    const navigate = useNavigate();

    const redirect = location.search ? location.search.split('=')[1] : '/';

    const handleGoogleLogin = async () => {
        try {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider);
            const user = result.user;

            // Get ID Token
            const token = await user.getIdToken();

            // Check if user exists in Firestore
            const userDocRef = doc(db, 'users', user.uid);
            const userDocSnap = await getDoc(userDocRef);

            let isAdmin = false;
            let name = user.displayName || user.email;

            if (!userDocSnap.exists()) {
                // Create user if not exists (using backend to match register flow)
                const config = {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    }
                };

                await axios.post('/api/users', {
                    name: user.displayName || user.email.split('@')[0],
                    email: user.email,
                    uid: user.uid
                }, config);
            } else {
                const userData = userDocSnap.data();
                isAdmin = userData.isAdmin || false;
                name = userData.name || name;
            }

            const userInfo = {
                _id: user.uid,
                name: name,
                email: user.email,
                token: token,
                isAdmin: isAdmin
            };

            localStorage.setItem('userInfo', JSON.stringify(userInfo));
            navigate(redirect);

        } catch (err) {
            console.error(err);
            setError(err.message || "Google Sign In Failed");
        }
    };

    const submitHandler = async (e) => {
        e.preventDefault();
        try {
            // 1. Login with Firebase Client SDK
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 2. Get ID Token
            const token = await user.getIdToken();

            // 3. Fetch User Details from Firestore to check isAdmin
            const userDocRef = doc(db, 'users', user.uid);
            const userDocSnap = await getDoc(userDocRef);

            let isAdmin = false;
            let name = user.displayName || email;

            if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                isAdmin = userData.isAdmin || false;
                name = userData.name || name;
            }

            const userInfo = {
                _id: user.uid,
                name: name,
                email: user.email,
                token: token, // This ID token is sent to backend in Bearer header
                isAdmin: isAdmin
            };

            localStorage.setItem('userInfo', JSON.stringify(userInfo));
            navigate(redirect);
        } catch (err) {
            console.error(err);
            setError(err.message);
        }
    };

    return (
        <div className="login-page-root">
            {/* Left Side - Form */}
            <div className="login-form-container">
                <div style={{ maxWidth: '400px', width: '100%', margin: '0 auto' }}>
                    <h1 className="login-title">Welcome Back</h1>

                    {error && <div className="login-error">{error}</div>}

                    <form onSubmit={submitHandler}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="email">Email address</label>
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
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>

                        <button type="submit" className="login-submit-btn">
                            Sign In
                        </button>
                    </form>

                    <div className="login-divider">
                        <span>Or</span>
                    </div>

                    {/* Social Login */}
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                        <button
                            type="button"
                            onClick={handleGoogleLogin}
                            style={{ flex: 1, padding: '0.6rem', border: '1px solid #e2e8f0', borderRadius: '0.5rem', background: 'white', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
                        >
                            <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" style={{ width: '1.25rem' }} />
                            <span style={{ fontSize: '0.9rem', color: '#1f2937' }}>Google</span>
                        </button>

                    </div>

                    <div className="login-footer">
                        Don't have an account? <Link to={redirect ? `/register?redirect=${redirect}` : '/register'} className="login-link">Sign Up</Link>
                    </div>
                </div>
            </div>

            {/* Right Side - Image */}
            <div className="login-image-container">
                <img
                    src={loginImg}
                    alt="Login Feature"
                    className="login-hero-img"
                />
            </div>
        </div>
    );
};

export default LoginPage;
