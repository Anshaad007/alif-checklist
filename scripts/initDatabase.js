require('dotenv').config();
const mongoose = require('mongoose');
const Class = require('../models/Class');
const User = require('../models/User');

const initDatabase = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS: 45000,
        });
        console.log('✅ Connected to MongoDB');

        // Create default admin teacher if doesn't exist
        const adminEmail = 'admin@alif.com';
        let adminTeacher = await User.findOne({ email: adminEmail });
        
        if (!adminTeacher) {
            adminTeacher = new User({
                name: 'Admin Teacher',
                email: adminEmail,
                password: 'admin123', // Change this in production!
                role: 'teacher'
            });
            await adminTeacher.save();
            console.log('✅ Admin teacher created');
            console.log('   Email: admin@alif.com');
            console.log('   Password: admin123');
            console.log('   ⚠️  Please change the password after first login!');
        } else {
            console.log('ℹ️  Admin teacher already exists');
        }

        // Create default classes
        const defaultClasses = ['Buds', 'Kids', 'Teens'];
        
        for (const className of defaultClasses) {
            const existingClass = await Class.findOne({ name: className });
            if (!existingClass) {
                const newClass = new Class({
                    name: className,
                    createdBy: adminTeacher._id
                });
                await newClass.save();
                console.log(`✅ Class "${className}" created`);
            } else {
                console.log(`ℹ️  Class "${className}" already exists`);
            }
        }

        console.log('\n🎉 Database initialization complete!');
        console.log('\nYou can now:');
        console.log('1. Start the server: npm start');
        console.log('2. Login as teacher with: admin@alif.com / admin123');
        console.log('3. Create student accounts from the teacher dashboard');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error initializing database:', error);
        process.exit(1);
    }
};

initDatabase();
