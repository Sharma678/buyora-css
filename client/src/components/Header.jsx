import { Link, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';

const Header = () => {
    const navigate = useNavigate();
    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    const logoutHandler = async () => {
        await signOut(auth);
        localStorage.removeItem('userInfo');
        navigate('/login');
    };

    return (
        <header style={{ backgroundColor: 'white', borderBottom: '1px solid var(--border-color)', padding: '1rem 0' }}>
            <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Link to="/" style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-color)' }}>
                    Buyora
                </Link>
                <nav style={{ display: 'flex', alignItems: 'center' }}>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            const query = e.target.search.value;
                            if (query.trim()) {
                                navigate(`/search?q=${query}`);
                            }
                        }}
                        style={{ display: 'flex' }}
                    >
                        <input
                            name="search"
                            type="text"
                            placeholder="Search Products..."
                            style={{ padding: '0.25rem 0.5rem', borderRadius: '0.25rem 0 0 0.25rem', border: '1px solid #ddd', borderRight: 'none' }}
                        />
                        <button type="submit" className="btn btn-primary" style={{ padding: '0.25rem 0.5rem', borderRadius: '0 0.25rem 0.25rem 0' }}>Search</button>
                    </form>
                    <Link to="/cart" style={{ margin: '0 1rem', color: 'var(--secondary-color)' }}>Cart</Link>
                    {userInfo ? (
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ margin: '0 1rem', fontWeight: 'bold' }}>{userInfo.name}</span>
                            <button onClick={logoutHandler} className="btn" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>Logout</button>
                        </div>
                    ) : (
                        <Link to="/login" style={{ margin: '0 1rem', color: 'var(--secondary-color)' }}>Sign In</Link>
                    )}
                    {userInfo && userInfo.isAdmin && (
                        <Link to="/admin/dashboard" style={{ margin: '0 1rem', color: 'var(--primary-color)', fontWeight: 'bold' }}>Dashboard</Link>
                    )}
                </nav>
            </div>
        </header>
    );
};

export default Header;
