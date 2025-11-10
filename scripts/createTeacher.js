require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

const createTeacher = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB\n');

        // Get teacher details
        const name = await question('Enter teacher name: ');
        const email = await question('Enter teacher email: ');
        const password = await question('Enter teacher password: ');

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        
        if (existingUser) {
            const update = await question('\n⚠️  User with this email already exists. Update password? (yes/no): ');
            
            if (update.toLowerCase() === 'yes' || update.toLowerCase() === 'y') {
                existingUser.password = password;
                await existingUser.save();
                console.log('\n✅ Teacher password updated successfully!');
                console.log(`   Email: ${email}`);
                console.log(`   Password: ${password}`);
            } else {
                console.log('\n❌ Operation cancelled');
            }
        } else {
            // Create new teacher
            const teacher = new User({
                name,
                email,
                password,
                role: 'teacher'
            });
            
            await teacher.save();
            console.log('\n✅ Teacher account created successfully!');
            console.log(`   Name: ${name}`);
            console.log(`   Email: ${email}`);
            console.log(`   Password: ${password}`);
        }

        rl.close();
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        rl.close();
        process.exit(1);
    }
};

createTeacher();
