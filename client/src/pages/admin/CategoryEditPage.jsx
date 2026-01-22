import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useParams, useNavigate } from 'react-router-dom';

const CategoryEditPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [isActive, setIsActive] = useState(true);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    useEffect(() => {
        const fetchCategory = async () => {
            try {
                const { data: category } = await axios.get(`/api/categories/${id}`);

                setName(category.name);
                setDescription(category.description || '');
                setIsActive(category.isActive);
                setLoading(false);
            } catch (err) {
                setError(err.response?.data?.message || err.message);
                setLoading(false);
            }
        };

        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
        } else {
            fetchCategory();
        }
    }, [id, navigate, userInfo]);

    const submitHandler = async (e) => {
        e.preventDefault();
        try {
            const config = {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${userInfo.token}`,
                },
            };

            await axios.put(
                `/api/categories/${id}`,
                {
                    name,
                    description,
                    isActive
                },
                config
            );

            navigate('/admin/categories');
        } catch (error) {
            alert(error.response?.data?.message || error.message);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (error) return <div>{error}</div>;

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <Link to="/admin/categories" className="btn btn-light" style={{ marginBottom: '1rem' }}>Go Back</Link>
            <h1>Edit Category</h1>
            <div className="card" style={{ maxWidth: '600px' }}>
                <form onSubmit={submitHandler}>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Name</label>
                        <input type="text" value={name} onChange={(e) => setName(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Description</label>
                        <textarea value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: '100%', padding: '0.5rem', height: '100px' }}></textarea>
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label>
                            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
                        </label>
                    </div>

                    <button type="submit" className="btn btn-primary">Update</button>
                </form>
            </div>
        </div>
    );
};

export default CategoryEditPage;
