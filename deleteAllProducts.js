require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const Vendor = require('./models/Vendor');

const deleteAllProducts = async () => {
	try {
		console.log('🗑️ Starting product cleanup process...\n');

		// Connect to MongoDB
		await mongoose.connect(process.env.MONGODB_URI);
		console.log('✅ Connected to MongoDB');

		// Get count before deletion
		const productCount = await Product.countDocuments();
		console.log(`📊 Found ${productCount} products to delete`);

		if (productCount === 0) {
			console.log('ℹ️ No products found to delete');
			return;
		}

		// Delete all products
		const deleteResult = await Product.deleteMany({});
		console.log(`🗑️ Deleted ${deleteResult.deletedCount} products`);

		// Clear product references from all vendors
		const vendorUpdateResult = await Vendor.updateMany(
			{},
			{ $set: { products: [] } }
		);
		console.log(`👤 Updated ${vendorUpdateResult.modifiedCount} vendors`);

		console.log('\n✅ Product cleanup completed successfully!');
		console.log('📊 Final Summary:');
		console.log(`   Products deleted: ${deleteResult.deletedCount}`);
		console.log(`   Vendors updated: ${vendorUpdateResult.modifiedCount}`);
	} catch (error) {
		console.error('❌ Product cleanup failed:', error.message);
		console.error('Full error:', error);
	} finally {
		mongoose.connection.close();
		console.log('🔌 Database connection closed');
	}
};

// Run the script
if (require.main === module) {
	deleteAllProducts();
}

module.exports = { deleteAllProducts };
