import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from '../firebase';
import axios from 'axios';

const RegisterPage = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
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
        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        try {
            // 1. Create user in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 2. Update profile with display name
            await updateProfile(user, { displayName: name });

            // 3. Create user document in Firestore via our backend (to ensure consistency)
            // or directly. Let's use the backend to follow the hybrid model established.
            const token = await user.getIdToken();
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                }
            };

            const { data } = await axios.post('/api/users', { name, email, uid: user.uid }, config);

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
        <div style={{
            minHeight: '80vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem'
        }}>
            <div className="card" style={{
                width: '100%',
                maxWidth: '450px',
                boxShadow: 'var(--shadow-lg)',
                padding: '2.5rem',
                backgroundColor: 'white'
            }}>
                <h1 style={{
                    textAlign: 'center',
                    fontSize: '1.875rem',
                    fontWeight: '700',
                    marginBottom: '2rem',
                    color: 'var(--text-color)'
                }}>
                    Create Account
                </h1>

                {error && (
                    <div style={{
                        backgroundColor: '#fee2e2',
                        color: 'var(--danger-color)',
                        padding: '0.75rem',
                        borderRadius: '0.375rem',
                        marginBottom: '1.5rem',
                        fontSize: '0.9rem',
                        textAlign: 'center'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={submitHandler}>
                    <div style={{ marginBottom: '1.25rem' }}>
                        <label style={{
                            display: 'block',
                            marginBottom: '0.5rem',
                            fontSize: '0.925rem',
                            fontWeight: '500',
                            color: '#475569'
                        }}>
                            Full Name
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. John Doe"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '0.75rem 1rem',
                                borderRadius: '0.375rem',
                                border: '1px solid #cbd5e1',
                                fontSize: '1rem',
                                color: 'var(--text-color)',
                                outline: 'none',
                                transition: 'border-color 0.2s',
                            }}
                            required
                        />
                    </div>

                    <div style={{ marginBottom: '1.25rem' }}>
                        <label style={{
                            display: 'block',
                            marginBottom: '0.5rem',
                            fontSize: '0.925rem',
                            fontWeight: '500',
                            color: '#475569'
                        }}>
                            Email Address
                        </label>
                        <input
                            type="email"
                            placeholder="name@company.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '0.75rem 1rem',
                                borderRadius: '0.375rem',
                                border: '1px solid #cbd5e1',
                                fontSize: '1rem',
                                color: 'var(--text-color)',
                                outline: 'none'
                            }}
                            required
                        />
                    </div>

                    <div style={{ marginBottom: '1.25rem' }}>
                        <label style={{
                            display: 'block',
                            marginBottom: '0.5rem',
                            fontSize: '0.925rem',
                            fontWeight: '500',
                            color: '#475569'
                        }}>
                            Password
                        </label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '0.75rem 1rem',
                                borderRadius: '0.375rem',
                                border: '1px solid #cbd5e1',
                                fontSize: '1rem',
                                color: 'var(--text-color)',
                                outline: 'none'
                            }}
                            required
                        />
                    </div>

                    <div style={{ marginBottom: '2rem' }}>
                        <label style={{
                            display: 'block',
                            marginBottom: '0.5rem',
                            fontSize: '0.925rem',
                            fontWeight: '500',
                            color: '#475569'
                        }}>
                            Confirm Password
                        </label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '0.75rem 1rem',
                                borderRadius: '0.375rem',
                                border: '1px solid #cbd5e1',
                                fontSize: '1rem',
                                color: 'var(--text-color)',
                                outline: 'none'
                            }}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{
                            width: '100%',
                            padding: '0.75rem',
                            fontSize: '1rem',
                            fontWeight: '600',
                            marginTop: '0.5rem'
                        }}
                    >
                        Sign Up
                    </button>
                </form>

                <div style={{
                    marginTop: '2rem',
                    paddingTop: '1.5rem',
                    borderTop: '1px solid #f1f5f9',
                    textAlign: 'center',
                    fontSize: '0.95rem',
                    color: '#64748b'
                }}>
                    Already have an account?{' '}
                    <Link
                        to={redirect ? `/login?redirect=${redirect}` : '/login'}
                        style={{ fontWeight: '600', color: 'var(--primary-color)' }}
                    >
                        Login here
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default RegisterPage;
