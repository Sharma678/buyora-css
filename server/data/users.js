const bcrypt = require('bcryptjs');

const users = [
    {
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'password123', // will be hashed by pre-save hook? Wait, insertMany DOES NOT trigger save middleware!
        // I need to hash it manually here or use create in loop.
        // Actually, I should use create or hash manually.
        // For seeder, I will hash manually.
        isAdmin: true,
    },
    {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        isAdmin: false,
    },
];

// Hash passwords
const usersWithHashedPasswords = users.map(user => {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(user.password, salt);
    return { ...user, password: hash };
});

module.exports = usersWithHashedPasswords;
