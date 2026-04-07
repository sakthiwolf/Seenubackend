const mongoose = require('mongoose');
require('dotenv').config();

async function deleteAllUsers() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');
    console.log('⏳ Deleting all users...\n');

    const db = mongoose.connection.db;
    const collection = db.collection('users');
    const count = await collection.countDocuments();
    
    if (count > 0) {
      await collection.deleteMany({});
      console.log(`✓ Deleted all users (${count} documents deleted)`);
    } else {
      console.log('- Users collection is already empty');
    }

    console.log('\n✅ All users deleted successfully!');
    
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB\n');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error deleting users:', error.message);
    process.exit(1);
  }
}

if (!process.env.MONGO_URI) {
  console.error('❌ Error: MONGO_URI is not defined in .env file');
  process.exit(1);
}

deleteAllUsers();