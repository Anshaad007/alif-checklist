/**
 * Script to migrate old checklist data format (day numbers) to new format (YYYY-MM-DD dates)
 * Run this once to convert existing data
 */

import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const migrateChecklistData = async () => {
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
        
        // Find all checklists that need migration
        const checklists = await db.collection('checklists').find({}).toArray();
        
        console.log(`Found ${checklists.length} checklists to check for migration`);
        
        let migratedCount = 0;
        
        for (const checklist of checklists) {
            let needsMigration = false;
            const newDays = {};
            
            if (checklist.days && typeof checklist.days === 'object') {
                for (const [key, value] of Object.entries(checklist.days)) {
                    // Check if key is a day number (not a date format)
                    if (!key.includes('-') && !isNaN(parseInt(key))) {
                        needsMigration = true;
                        const dayNum = parseInt(key);
                        
                        // Convert day number to proper date
                        if (dayNum >= 1 && dayNum <= 31) {
                            const year = checklist.year;
                            const month = checklist.month; // This should be 0-based from old data
                            const date = new Date(year, month, dayNum);
                            const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                            newDays[dateKey] = value;
                            console.log(`  Converting day ${dayNum} to ${dateKey} for ${year}-${month + 1}`);
                        }
                    } else {
                        // Keep existing date format as is
                        newDays[key] = value;
                    }
                }
                
                if (needsMigration) {
                    // Update the checklist with new format
                    await db.collection('checklists').updateOne(
                        { _id: checklist._id },
                        { $set: { days: newDays } }
                    );
                    
                    migratedCount++;
                    console.log(`✅ Migrated checklist for user ${checklist.userId} (${checklist.year}-${checklist.month + 1})`);
                }
            }
        }
        
        console.log(`\n🎉 Migration complete!`);
        console.log(`   Total checklists checked: ${checklists.length}`);
        console.log(`   Checklists migrated: ${migratedCount}`);
        console.log(`   Checklists already in new format: ${checklists.length - migratedCount}`);
        
    } catch (error) {
        console.error('❌ Error during migration:', error);
        process.exit(1);
    } finally {
        if (client) {
            await client.close();
            console.log('📝 Database connection closed');
        }
        process.exit(0);
    }
};

migrateChecklistData();
