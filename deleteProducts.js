const mongoose = require('mongoose');
require('dotenv').config();

async function deleteAllProducts() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');
    console.log('⏳ Deleting all products...\n');

    const db = mongoose.connection.db;
    const collection = db.collection('products');
    const count = await collection.countDocuments();
    
    if (count > 0) {
      await collection.deleteMany({});
      console.log(`✓ Deleted all products (${count} documents deleted)`);
    } else {
      console.log('- Products collection is already empty');
    }

    console.log('\n✅ All products deleted successfully!');
    
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB\n');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error deleting products:', error.message);
    process.exit(1);
  }
}

if (!process.env.MONGO_URI) {
  console.error('❌ Error: MONGO_URI is not defined in .env file');
  process.exit(1);
}

deleteAllProducts();