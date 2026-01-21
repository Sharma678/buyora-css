const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
// const connectDB = require('./config/db'); // Removed Mongo
// Firebase init is handled in config/firebase.js and lazily imported or used in controllers.
// We can just verify it inited.
require('./config/firebase');

const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const userRoutes = require('./routes/userRoutes');

dotenv.config();

// connectDB(); // Removed

const app = express();

app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));

app.get('/', (req, res) => {
    res.send('API is running (Firebase Mode)...');
});

app.use('/api/users', userRoutes);
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/content', require('./routes/contentRoutes'));

const path = require('path');
// app.use('/uploads', express.static(path.join(__dirname, '/uploads'))); // Removed local uploads static serve

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
