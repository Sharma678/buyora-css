const express = require('express');
const router = express.Router();
const {
    getSections,
    getAdminSections,
    createSection,
    updateSection,
    deleteSection,
    getContentBySlug,
    getAdminPages,
    upsertPage
} = require('../controllers/contentController');
const { protect, admin } = require('../middleware/authMiddleware');
const { db } = require('../config/firebase');

router.route('/all').get(protect, admin, getAdminPages);
router.route('/sections').get(getSections).post(protect, admin, createSection);
router.route('/admin/sections').get(protect, admin, getAdminSections);
router.route('/sections/:id').put(protect, admin, updateSection).delete(protect, admin, deleteSection);
router.route('/slug/:slug').get(getContentBySlug);
router.route('/page').post(protect, admin, upsertPage);

router.route('/sections/:id').get(async (req, res) => {
    const doc = await db.collection('content').doc(req.params.id).get();
    if (doc.exists) res.json({ _id: doc.id, ...doc.data() });
    else res.status(404).send('Not found');
});

module.exports = router;
