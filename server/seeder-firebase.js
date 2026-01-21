const { admin, db, auth } = require('./config/firebase');
const products = require('./data/products');

const seedData = async () => {
    try {
        console.log('Seeding Data...');

        // 1. Create Categories
        const categories = ['Electronics', 'Clothing', 'Home'];
        const categoryIds = {};

        for (const catName of categories) {
            // Check if exists
            const snapshot = await db.collection('categories').where('name', '==', catName).get();
            if (snapshot.empty) {
                const docRef = await db.collection('categories').add({
                    name: catName,
                    description: `Category for ${catName}`,
                    isActive: true,
                    createdAt: new Date().toISOString()
                });
                categoryIds[catName] = docRef.id;
                console.log(`Created Category: ${catName}`);
            } else {
                categoryIds[catName] = snapshot.docs[0].id;
                console.log(`Category exists: ${catName}`);
            }
        }

        // 2. Create Admin User
        const adminEmail = 'admin@example.com';
        const adminPassword = 'password123';
        let adminUid;

        try {
            const userRecord = await auth.getUserByEmail(adminEmail);
            adminUid = userRecord.uid;
            console.log(`Admin User exists: ${adminUid}`);
        } catch (error) {
            if (error.code === 'auth/user-not-found') {
                const userRecord = await auth.createUser({
                    email: adminEmail,
                    password: adminPassword,
                    displayName: 'Admin User',
                    emailVerified: true
                });
                adminUid = userRecord.uid;
                console.log(`Created Admin User: ${adminUid}`);
            } else {
                throw error;
            }
        }

        // 3. Create/Update Admin in Firestore
        await db.collection('users').doc(adminUid).set({
            name: 'Admin User',
            email: adminEmail,
            isAdmin: true,
            createdAt: new Date().toISOString()
        }, { merge: true });
        console.log('Admin User Doc Synced');

        // 4. Create Products
        // Assign first product to Electronics, others randomly or detailed
        // Products in file: Airpods, iPhone, Camera. All Electronics.
        const electronicCatId = categoryIds['Electronics'];

        for (const product of products) {
            // Check if product exists by name (simple check)
            const snapshot = await db.collection('products').where('name', '==', product.name).get();
            if (snapshot.empty) {
                await db.collection('products').add({
                    ...product,
                    category: electronicCatId,
                    user: adminUid,
                    sku: Math.floor(1000 + Math.random() * 9000), // Helper for seeder
                    isActive: true,
                    createdAt: new Date().toISOString()
                });
                console.log(`Created Product: ${product.name}`);
            } else {
                console.log(`Product exists: ${product.name}`);
            }
        }

        console.log('Data Imported!');
        process.exit();
    } catch (error) {
        console.error(`${error}`);
        process.exit(1);
    }
};

seedData();
