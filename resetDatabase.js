const mongoose = require('mongoose');
require('dotenv').config();

const models = [
  'User',
  'Seller',
  'Product',
  'Order',
  'Cart',
  'CartItem',
  'OrderItem',
  'Review',
  'Wishlist',
  'Address',
  'Transaction',
  'Coupon',
  'Category',
  'Deal',
  'PaymentOrder',
  'HomeCategory',
  'VerificationCode',
  'Candidate',
  'Interview',
  'Position',
  'SelllerReposrt'
];

async function resetDatabase() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');
    console.log('⏳ Clearing all collections...\n');

    // Clear all collections
    const db = mongoose.connection.db;
    
    for (const modelName of models) {
      try {
        const collection = db.collection(modelName.toLowerCase());
        const count = await collection.countDocuments();
        
        if (count > 0) {
          await collection.deleteMany({});
          console.log(`✓ Cleared "${modelName}" collection (${count} documents deleted)`);
        } else {
          console.log(`- "${modelName}" collection is already empty`);
        }
      } catch (err) {
        console.log(`⚠ "${modelName}" collection doesn't exist or error occurred`);
      }
    }

    console.log('\n✅ All data cleared successfully!');
    console.log('📝 System will auto-create default admin user on next startup');
    console.log('\n🔑 Default Admin Credentials:');
    console.log('   Email: codewithzosh@gmail.com');
    console.log('   Password: codewithzosh');
    console.log('   Role: ROLE_ADMIN\n');

    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB\n');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error resetting database:', error.message);
    process.exit(1);
  }
}

if (!process.env.MONGO_URI) {
  console.error('❌ Error: MONGO_URI is not defined in .env file');
  process.exit(1);
}

resetDatabase();
