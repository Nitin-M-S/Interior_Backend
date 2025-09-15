require('dotenv').config();
const { deleteAllProducts } = require('./deleteAllProducts');
const { seedProductsWithImages } = require('./seedProductsWithImages');

const resetProducts = async () => {
	try {
		console.log('🔄 Starting complete product reset process...\n');

		// Step 1: Delete all existing products
		console.log('📋 Step 1: Cleaning up existing products...');
		await deleteAllProducts();

		// Wait a moment
		await new Promise((resolve) => setTimeout(resolve, 2000));

		// Step 2: Seed new products with proper Cloudinary images
		console.log('\n📋 Step 2: Creating new products with Cloudinary images...');
		await seedProductsWithImages();

		console.log('\n🎉 Complete product reset successful!');
		console.log('✅ Your products now work exactly like categories!');
	} catch (error) {
		console.error('💥 Product reset failed:', error.message);
	}
};

// Run the script
if (require.main === module) {
	resetProducts();
}

module.exports = { resetProducts };
