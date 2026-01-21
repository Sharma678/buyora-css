const express = require('express');
const multer = require('multer');
const { storage } = require('../config/firebase');

const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

router.post('/', protect, admin, upload.single('image'), async (req, res) => {
    if (!req.file) {
        return res.status(400).send('No file uploaded');
    }

    const bucket = storage.bucket();
    // If we didn't specify bucket in init, it uses default. 
    // If using service account without bucket, we need to pass bucket name or configure it in init.
    // For now assuming init default or configured.

    const blob = bucket.file(`images/${Date.now()}-${req.file.originalname}`);
    const blobStream = blob.createWriteStream({
        resumable: false,
        contentType: req.file.mimetype,
    });

    blobStream.on('error', (err) => {
        res.status(500).send({ message: err.message });
    });

    blobStream.on('finish', async () => {
        // Make public (requires bucket permission)
        // Or get signed URL.
        // For simplicity in this demo, let's try getSignedUrl or assume public access.
        // Usually: "await blob.makePublic();"

        try {
            // For production, making public is common for assets.
            // We can also use getSignedUrl
            const [url] = await blob.getSignedUrl({
                action: 'read',
                expires: '03-09-2491'
            });
            // Or construct public URL if object is public: https://storage.googleapis.com/${bucket.name}/${blob.name}
            res.send(url);
        } catch (e) {
            res.status(500).send({ message: 'Error getting public URL' });
        }
    });

    blobStream.end(req.file.buffer);
});

module.exports = router;
