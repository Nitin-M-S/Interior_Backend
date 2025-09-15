const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
require('dotenv').config();

const migrateProductCategories = async () => {
	try {
		await mongoose.connect(process.env.MONGODB_URI);
		console.log('✅ Connected to MongoDB');

		// Get all existing products
		const products = await Product.find({});
		console.log(`📦 Found ${products.length} products to check`);

		// Get all categories
		const categories = await Category.find({ isActive: true });
		const categoryTitles = categories.map((cat) => cat.title);
		console.log(`📂 Available categories: ${categoryTitles.join(', ')}`);

		let updatedCount = 0;
		let errorCount = 0;

		for (const product of products) {
			try {
				// Check if product category exists in Category collection
				const categoryExists = categoryTitles.includes(product.category);

				if (!categoryExists) {
					console.log(
						`⚠️ Product "${product.name}" has invalid category: "${product.category}"`
					);
					// You can either:
					// 1. Update to a default category
					// 2. Mark as inactive
					// 3. Delete the product
					// For now, let's update to "Full Home Design" as default
					product.category = 'Full Home Design';
					await product.save();
					updatedCount++;
					console.log(`   ✅ Updated to: "Full Home Design"`);
				}
			} catch (error) {
				console.error(
					`❌ Error updating product ${product.name}:`,
					error.message
				);
				errorCount++;
			}
		}

		console.log(`\n📊 Migration Summary:`);
		console.log(`   ✅ Products updated: ${updatedCount}`);
		console.log(`   ❌ Errors: ${errorCount}`);
		console.log(`   📦 Total products: ${products.length}`);
	} catch (error) {
		console.error('💥 Migration failed:', error.message);
	} finally {
		mongoose.connection.close();
	}
};

if (require.main === module) {
	migrateProductCategories();
}

module.exports = { migrateProductCategories };
