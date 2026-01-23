import { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './UserListPage.css';

const UserListPage = () => {
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchField, setSearchField] = useState('name'); // 'id', 'name', 'email'
    const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    useEffect(() => {
        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
            return;
        }

        const fetchUsers = async () => {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${userInfo.token}` }
                };
                const { data } = await axios.get('/api/users', config);
                setUsers(data);
                setLoading(false);
            } catch (err) {
                setError(err.response?.data?.message || err.message);
                setLoading(false);
            }
        };

        fetchUsers();
    }, [navigate, userInfo]);

    // Sorting Logic
    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const sortedUsers = useMemo(() => {
        let sortableItems = [...users];
        if (sortConfig.key !== null) {
            sortableItems.sort((a, b) => {
                let aValue = a[sortConfig.key] || '';
                let bValue = b[sortConfig.key] || '';

                // Handle complex nested Sort if needed, simple for now
                if (typeof aValue === 'string') aValue = aValue.toLowerCase();
                if (typeof bValue === 'string') bValue = bValue.toLowerCase();

                if (aValue < bValue) {
                    return sortConfig.direction === 'asc' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'asc' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [users, sortConfig]);

    // Filtering Logic
    const filteredUsers = useMemo(() => {
        return sortedUsers.filter(user => {
            if (!searchQuery) return true;
            const query = searchQuery.toLowerCase();

            if (searchField === 'id') return user._id.toLowerCase().includes(query);
            if (searchField === 'name') return (user.name || '').toLowerCase().includes(query);
            if (searchField === 'email') return (user.email || '').toLowerCase().includes(query);

            // Default generic search
            return (
                (user.name || '').toLowerCase().includes(query) ||
                (user.email || '').toLowerCase().includes(query)
            );
        });
    }, [sortedUsers, searchQuery, searchField]);

    if (loading) return <div style={{ padding: '2rem' }}>Loading Users...</div>;
    if (error) return <div style={{ padding: '2rem', color: 'red' }}>{error}</div>;

    return (
        <div className="user-list-container">
            <div className="page-header">
                <h1 className="page-title">Manage Users</h1>
                <button className="add-user-btn" onClick={() => alert('Add User functionality via Modal coming soon!')}>
                    <span>+</span> Add User
                </button>
            </div>

            <div className="toolbar">
                <div className="filter-select-wrapper">
                    <select
                        className="filter-select"
                        value={searchField}
                        onChange={(e) => setSearchField(e.target.value)}
                    >
                        <option value="name">Name</option>
                        <option value="email">Email</option>
                        <option value="id">ID</option>
                    </select>
                </div>
                <div className="search-bar-wrapper">
                    <input
                        type="text"
                        className="search-input"
                        placeholder="Search..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="row-count">
                    {filteredUsers.length} of {users.length} rows
                </div>
            </div>

            <div className="table-container">
                <table className="users-table">
                    <thead>
                        <tr>
                            <th onClick={() => handleSort('name')}>
                                NAME {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                            </th>
                            <th onClick={() => handleSort('email')}>
                                EMAIL {sortConfig.key === 'email' && (sortConfig.direction === 'asc' ? '▲' : '▼')}
                            </th>
                            <th onClick={() => handleSort('lastLoginAt')}>
                                LAST LOGIN
                            </th>
                            {/* <th onClick={() => handleSort('isAdmin')}>ROLE</th> */}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map(user => (
                            <tr key={user._id}>
                                <td>
                                    <div className="user-name">{user.name}</div>
                                </td>
                                <td>
                                    <div className="user-email">{user.email}</div>
                                </td>
                                <td style={{ color: '#64748b', fontSize: '0.9rem' }}>
                                    {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never'}
                                </td>
                                {/* <td>{user.isAdmin ? <span style={{color: 'green', fontWeight: 'bold'}}>Admin</span> : 'User'}</td> */}
                            </tr>
                        ))}
                        {filteredUsers.length === 0 && (
                            <tr>
                                <td colSpan={3} style={{ textAlign: 'center', padding: '2rem' }}>No users found</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default UserListPage;
