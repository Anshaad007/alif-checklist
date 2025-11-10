const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const jwtSecret = crypto.randomBytes(64).toString('hex');

const envContent = `PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://alif-admin007:Aalif321bc@alif.vxj8lvu.mongodb.net/?appName=alif
JWT_SECRET=${jwtSecret}
FRONTEND_URL=http://localhost:8000
`;

const envPath = path.join(__dirname, '.env');

fs.writeFileSync(envPath, envContent, 'utf8');
console.log('✅ .env file updated with secure JWT_SECRET');
console.log('\nNew JWT_SECRET:', jwtSecret);
