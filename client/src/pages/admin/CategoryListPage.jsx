import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const CategoryListPage = () => {
    const navigate = useNavigate();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const userInfo = JSON.parse(localStorage.getItem('userInfo'));

    const fetchCategories = async () => {
        try {
            const { data } = await axios.get('/api/categories');
            setCategories(data);
            setLoading(false);
        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
        } else {
            fetchCategories();
        }
    }, [navigate, userInfo]);

    const createCategoryHandler = async () => {
        const name = prompt('Enter category name:');
        if (name) {
            try {
                const config = {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userInfo.token}`,
                    },
                };
                await axios.post('/api/categories', { name }, config);
                fetchCategories();
            } catch (err) {
                alert(err.response?.data?.message || err.message);
            }
        }
    };

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1>Categories</h1>
                <button className="btn btn-primary" onClick={createCategoryHandler}>
                    <i className="fas fa-plus"></i> Create Category
                </button>
            </div>

            {loading ? <div>Loading...</div> : error ? <div>{error}</div> : (
                <table style={{ width: '100%', marginTop: '1rem', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid #ddd', textAlign: 'left' }}>
                            <th style={{ padding: '0.5rem' }}>ID</th>
                            <th style={{ padding: '0.5rem' }}>NAME</th>
                            <th style={{ padding: '0.5rem' }}>DESCRIPTION</th>
                            <th style={{ padding: '0.5rem' }}>ACTIONS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {categories.map(category => (
                            <tr key={category._id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '0.5rem' }}>{category._id}</td>
                                <td style={{ padding: '0.5rem' }}>{category.name}</td>
                                <td style={{ padding: '0.5rem' }}>{category.description}</td>
                                <td style={{ padding: '0.5rem' }}>
                                    <Link to={`/admin/category/${category._id}/edit`} className="btn" style={{ marginRight: '0.5rem', backgroundColor: '#e2e8f0' }}>
                                        Edit
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default CategoryListPage;
