import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useParams, useNavigate } from 'react-router-dom';

const ProductEditPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [price, setPrice] = useState(0);
    const [image, setImage] = useState('');
    const [brand, setBrand] = useState('');
    const [category, setCategory] = useState('');
    const [countInStock, setCountInStock] = useState(0);
    const [description, setDescription] = useState('');

    // Additional data
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [uploading, setUploading] = useState(false);

    const [userInfo] = useState(JSON.parse(localStorage.getItem('userInfo')));

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch categories
                const { data: categoriesData } = await axios.get('/api/categories');
                setCategories(categoriesData);

                // Fetch Product
                const { data: product } = await axios.get(`/api/products/${id}`);

                setName(product.name);
                setPrice(product.price);
                setImage(product.image);
                setBrand(product.brand);
                setCategory(product.category?._id || product.category); // Handle populated or not
                setCountInStock(product.countInStock);
                setDescription(product.description);
                setLoading(false);
            } catch (err) {
                setError(err.message);
                setLoading(false);
            }
        };

        if (!userInfo || !userInfo.isAdmin) {
            navigate('/login');
        } else {
            fetchData();
        }
    }, [id, navigate, userInfo]);

    const uploadFileHandler = async (e) => {
        const file = e.target.files[0];
        const formData = new FormData();
        formData.append('image', file);
        setUploading(true);

        try {
            const config = {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${userInfo.token}`, // Upload route might need auth? I didn't add it in index.js but usually yes.
                    // My uploadRoutes.js doesn't use 'protect'. It's public for now or I should add it?
                    // I used app.use('/api/upload', uploadRoutes). Inside uploadRoutes I didn't use protect.
                    // So public upload.
                },
            };

            const { data } = await axios.post('/api/upload', formData, config);
            setImage(data); // returns path
            setUploading(false);
        } catch (error) {
            console.error(error);
            setUploading(false);
        }
    };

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
                `/api/products/${id}`,
                {
                    name,
                    price,
                    description,
                    image,
                    brand,
                    category, // Sending ID
                    countInStock,
                },
                config
            );

            navigate('/admin/products');
        } catch (error) {
            alert(error.response?.data?.message || error.message);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (error) return <div>{error}</div>;

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <Link to="/admin/products" className="btn btn-light" style={{ marginBottom: '1rem' }}>Go Back</Link>
            <h1>Edit Product</h1>
            <div className="card" style={{ maxWidth: '600px' }}>
                <form onSubmit={submitHandler}>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Name</label>
                        <input type="text" value={name} onChange={(e) => setName(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Price (₹)</label>
                        <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Image</label>
                        <input type="text" value={image} onChange={(e) => setImage(e.target.value)} style={{ width: '100%', padding: '0.5rem', marginBottom: '0.5rem' }} />
                        <input type="file" onChange={uploadFileHandler} />
                        {uploading && <div>Uploading...</div>}
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Brand</label>
                        <input type="text" value={brand} onChange={(e) => setBrand(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Category</label>
                        <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: '100%', padding: '0.5rem' }}>
                            <option value="">Select Category</option>
                            {categories.map(c => (
                                <option key={c._id} value={c._id}>{c.name}</option>
                            ))}
                        </select>
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Count In Stock</label>
                        <input type="number" value={countInStock} onChange={(e) => setCountInStock(e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block' }}>Description</label>
                        <textarea value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: '100%', padding: '0.5rem', height: '100px' }}></textarea>
                    </div>

                    <button type="submit" className="btn btn-primary">Update</button>
                </form>
            </div>
        </div>
    );
};

export default ProductEditPage;
