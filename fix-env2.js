const fs = require('fs');
const path = require('path');

// Use standard connection string format
const envContent = `PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://alif-admin007:Aalif321bc@alif.vxj8lvu.mongodb.net/alif-school?retryWrites=true&w=majority
JWT_SECRET=9c8159724472af44cbacb87b949646c43f599fb5b3ac1afcb0eb4f4988edfa2b2606f3221e34188450d124946d449545c6533a1b57b4475f9fa2afb6c2f1a25b
FRONTEND_URL=http://localhost:8000
`;

const envPath = path.join(__dirname, '.env');

fs.writeFileSync(envPath, envContent, 'utf8');
console.log('✅ .env file updated with simplified MongoDB URI');
