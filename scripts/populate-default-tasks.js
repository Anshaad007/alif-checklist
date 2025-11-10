const mongoose = require('mongoose');
require('dotenv').config();

// Import the ChecklistTemplate model
const ChecklistTemplate = require('../models/ChecklistTemplate');

// Default tasks to populate
const defaultTasks = [
    "രാവിലെ എഴുന്നേൽക്കുമ്പോൾ പ്രാർത്ഥന ചൊല്ലിയോ?",
    "മാതാപിതാക്കളോട് സലാം പറഞ്ഞോ?",
    "മദ്റസയിലെടുത്ത ഖുർആന് പാഠഭാഗങ്ങൾ പാരായണം ചെയ്തോ?",
    "ഉമ്മയും ഉപ്പയും പറഞ്ഞ കാര്യങ്ങളൊക്കെയും വാശി കൂടാതെ അനുസരിച്ചോ",
    "അറബിക് ഹോം വർക്കുകൾ ചെയ്‌ത്‌ ഫോളോപ്പ് ഗ്രൂപ്പിലേക്ക് അയച്ച് കൊടുത്തിട്ടുണ്ടോ?",
    "ഉപ്പാക്കും ഉമ്മാക്കും വല്ലിപ്പാക്കും വല്ലിമ്മാക്കും ഉമ്മ കൊടുത്തി ട്ടുണ്ടോ?",
    "വീട്ടിലെ മറ്റുള്ളവരുടെ കൂടെ നോമ്പ് നോറ്റിട്ടുണ്ടോ?",
    "മഗ്‌രിബ് നമസ്ക്കാരം നിർവ്വഹിച്ചിട്ടുണ്ടോ?",
    "നിങ്ങൾ പഠിച്ച ദുആ ദിഖ്റുകൾ ചൊല്ലിയിട്ടുണ്ടോ?",
    "ഇസ്ലാമിക് സ്റ്റഡീസ് ആക്റ്റിവിറ്റികൾ ഫോളോപ്പ് ഗ്രൂപ്പിലേക്ക് അയച്ചിട്ടുണ്ടോ?",
    "സ്കൂളിലേയും മദ്റസിയിലേയും അധ്യാപകർക്ക് വേണ്ടി പ്രാർത്ഥി ച്ചിട്ടുണ്ടോ?",
    "കൂട്ടുകാരോടൊത്ത് കളിച്ചിട്ടുണ്ടോ?",
    "ക്ലാസ് വാട്സാപ്പ് ഗ്രൂപ്പിൽ ഖുർആൻ ടീച്ചർ അയച്ച ഓഡിയോ ക്ലാസ് 3 തവണയെങ്കിലും കേട്ടിട്ടുണ്ടോ?",
    "നോട്ട് ബുക്കിൽ പാഠഭാഗങ്ങൾ വൃത്തിയായി എഴുതാറുണ്ടോ?",
    "രാത്രി ഉറങ്ങുന്നതിന് മുമ്പ് പ്രാർത്ഥന ചൊല്ലിയിട്ടുണ്ടോ?"
];

async function populateDefaultTasks() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
            socketTimeoutMS: 45000,
        });
        console.log('✅ Connected to MongoDB');

        // Check if tasks already exist
        const existingTasks = await ChecklistTemplate.find();
        if (existingTasks.length > 0) {
            console.log(`ℹ️  Found ${existingTasks.length} existing tasks. Skipping population.`);
            process.exit(0);
        }

        // Create a dummy teacher ID (you might want to use an actual teacher ID)
        const dummyTeacherId = new mongoose.Types.ObjectId();

        // Create tasks
        const tasks = defaultTasks.map((description, index) => ({
            description,
            order: index + 1,
            status: 'active',
            createdBy: dummyTeacherId
        }));

        // Insert tasks
        const result = await ChecklistTemplate.insertMany(tasks);
        console.log(`✅ Successfully created ${result.length} default checklist tasks`);

        // List created tasks
        console.log('\n📋 Created tasks:');
        result.forEach((task, index) => {
            console.log(`${index + 1}. ${task.description}`);
        });

    } catch (error) {
        console.error('❌ Error populating default tasks:', error);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
        console.log('\n🔌 Disconnected from MongoDB');
        process.exit(0);
    }
}

// Run the script
populateDefaultTasks();
