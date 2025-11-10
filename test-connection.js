require('dotenv').config();
const mongoose = require('mongoose');

console.log('Testing MongoDB Connection...\n');
console.log('Environment Variables:');
console.log('- MONGODB_URI:', process.env.MONGODB_URI ? '✅ Set' : '❌ Not set');
console.log('- JWT_SECRET:', process.env.JWT_SECRET ? '✅ Set' : '❌ Not set');
console.log('- PORT:', process.env.PORT || '5000 (default)');
console.log('\n');

if (!process.env.MONGODB_URI) {
    console.error('❌ MONGODB_URI is not set in .env file!');
    console.log('\nTo fix this:');
    console.log('1. Run: node fix-env2.js');
    console.log('2. Or manually create a .env file with MONGODB_URI');
    process.exit(1);
}

const testConnection = async () => {
    try {
        console.log('Attempting to connect to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected successfully!');
        console.log(`   Database: ${mongoose.connection.name}`);
        console.log(`   Host: ${mongoose.connection.host}`);
        
        // Test collections
        const collections = await mongoose.connection.db.listCollections().toArray();
        console.log(`\n📦 Collections found: ${collections.length}`);
        collections.forEach(col => {
            console.log(`   - ${col.name}`);
        });
        
        await mongoose.connection.close();
        console.log('\n✅ Connection test successful!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ MongoDB connection failed!');
        console.error('Error:', error.message);
        console.log('\nPossible solutions:');
        console.log('1. Check if .env file exists');
        console.log('2. Verify MONGODB_URI is correct');
        console.log('3. Check network connection');
        console.log('4. Run: node fix-env2.js to recreate .env file');
        process.exit(1);
    }
};

testConnection();
