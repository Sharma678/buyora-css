const { db } = require('../config/firebase');

const logActivity = async (userId, action, details) => {
    try {
        await db.collection('activity_logs').add({
            userId,
            action,
            details,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error logging activity:', error);
    }
};

module.exports = logActivity;
