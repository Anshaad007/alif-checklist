/**
 * Script to add an admin user to MongoDB
 * Compatible with Cloudflare Workers setup (ES Modules version)
 */

import { MongoClient } from 'mongodb';
import crypto from 'crypto';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Hash password using the same method as the Cloudflare Worker
 */
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const addAdminUser = async () => {
    let client;
    
    try {
        // Get admin details from environment or use defaults
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@alif.com';
        const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
        const adminName = process.env.ADMIN_NAME || 'Administrator';
        const adminRole = process.env.ADMIN_ROLE || 'teacher';
        
        // Connect to MongoDB
        client = new MongoClient(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS: 45000,
        });
        
        await client.connect();
        console.log('✅ Connected to MongoDB');
        
        const db = client.db();
        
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

addAdminUser();
