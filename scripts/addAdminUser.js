/**
 * Script to add an admin user to MongoDB
 * Compatible with Cloudflare Workers setup
 */

import { MongoClient } from 'mongodb';
import { hashPassword } from '../worker/utils/auth.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const addAdminUser = async () => {
    let client;
    
    try {
        // Connect to MongoDB
        client = new MongoClient(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS: 45000,
        });
        
        await client.connect();
        console.log('✅ Connected to MongoDB');
        
        const db = client.db();
        
        // Admin user details - customize these as needed
        const adminEmail = 'admin@alif.com';
        const adminPassword = 'admin123'; // Change this!
        const adminName = 'Administrator';
        const adminRole = 'teacher';
        
        // Check if admin already exists
        const existingAdmin = await db.collection('users').findOne({ email: adminEmail });
        
        if (existingAdmin) {
            console.log('ℹ️  Admin user already exists with email:', adminEmail);
            console.log('   User ID:', existingAdmin._id.toString());
            console.log('   Name:', existingAdmin.name);
            console.log('   Role:', existingAdmin.role);
            return;
        }
        
        // Hash the password
        const hashedPassword = await hashPassword(adminPassword);
        
        // Create admin user
        const adminUser = {
            name: adminName,
            email: adminEmail,
            password: hashedPassword,
            role: adminRole,
            createdAt: new Date(),
        };
        
        const result = await db.collection('users').insertOne(adminUser);
        
        console.log('✅ Admin user created successfully!');
        console.log('   User ID:', result.insertedId.toString());
        console.log('   Email:', adminEmail);
        console.log('   Password:', adminPassword);
        console.log('   Name:', adminName);
        console.log('   Role:', adminRole);
        console.log('');
        console.log('⚠️  IMPORTANT: Change the password after first login!');
        console.log('');
        console.log('🎉 You can now login with these credentials:');
        console.log(`   Email: ${adminEmail}`);
        console.log(`   Password: ${adminPassword}`);
        
    } catch (error) {
        console.error('❌ Error adding admin user:', error);
        process.exit(1);
    } finally {
        if (client) {
            await client.close();
            console.log('📝 Database connection closed');
        }
        process.exit(0);
    }
};

// Allow customization via command line arguments
const args = process.argv.slice(2);
if (args.length >= 2) {
    const [email, password, name, role] = args;
    console.log('Using custom admin details from command line arguments...');
    
    // Override defaults with command line arguments
    process.env.ADMIN_EMAIL = email;
    process.env.ADMIN_PASSWORD = password;
    if (name) process.env.ADMIN_NAME = name;
    if (role) process.env.ADMIN_ROLE = role;
}

addAdminUser();
