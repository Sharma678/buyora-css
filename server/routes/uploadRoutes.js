const express = require('express');
const multer = require('multer');
const { storage } = require('../config/firebase');

const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

router.post('/', protect, admin, upload.array('images'), async (req, res) => {
    console.log('Upload Request Received');
    if (!req.files || req.files.length === 0) {
        console.log('No files in request');
        return res.status(400).send('No files uploaded');
    }

    const bucket = storage.bucket();
    if (!bucket.name) {
        return res.status(500).send({ message: 'Server storage configuration error' });
    }

    try {
        const uploadPromises = req.files.map(file => {
            return new Promise((resolve, reject) => {
                const blob = bucket.file(`images/${Date.now()}-${file.originalname}`);
                const blobStream = blob.createWriteStream({
                    resumable: false,
                    contentType: file.mimetype,
                });

                blobStream.on('error', (err) => reject(err));

                blobStream.on('finish', async () => {
                    try {
                        const [url] = await blob.getSignedUrl({
                            action: 'read',
                            expires: '03-09-2491'
                        });
                        resolve(url);
                    } catch (e) {
                        reject(e);
                    }
                });

                blobStream.end(file.buffer);
            });
        });

        const urls = await Promise.all(uploadPromises);
        console.log('Files uploaded successfully:', urls);
        res.send(urls); // Returns array of URLs
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).send({ message: 'Upload failed: ' + error.message });
    }
});

module.exports = router;
