const mongoose = require('mongoose');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Vendor = require('./models/Vendor');
require('dotenv').config();

const verifyData = async () => {
	try {
		await mongoose.connect(process.env.MONGODB_URI);
		console.log('✅ Connected to MongoDB\n');

		// Check Categories
		const categories = await Category.find({});
		console.log('📂 Categories in database:');
		categories.forEach((cat, index) => {
			console.log(`   ${index + 1}. "${cat.title}" (${cat.type})`);
		});

		// Check Vendors and their categories
		const vendors = await Vendor.find({});
		console.log(`\n👤 Vendors: ${vendors.length}`);
		vendors.forEach((vendor) => {
			console.log(`   ${vendor.name}:`);
			console.log(`     Categories: [${vendor.categories.join(', ')}]`);
		});

		// Check Products
		const products = await Product.find({});
		console.log(`\n📦 Products: ${products.length}`);

		// Check for category mismatches
		const categoryTitles = categories.map((cat) => cat.title);
		const invalidProducts = await Product.find({
			category: { $nin: categoryTitles },
		});

		if (invalidProducts.length > 0) {
			console.log('\n⚠️ Products with invalid categories:');
			invalidProducts.forEach((product) => {
				console.log(`   "${product.name}" has category: "${product.category}"`);
			});
		} else {
			console.log('\n✅ All products have valid categories');
		}

		// Check for vendor category mismatches
		const invalidVendors = [];
		for (const vendor of vendors) {
			const invalidCategories = vendor.categories.filter(
				(cat) => !categoryTitles.includes(cat)
			);
			if (invalidCategories.length > 0) {
				invalidVendors.push({
					vendor: vendor.name,
					invalidCategories,
				});
			}
		}

		if (invalidVendors.length > 0) {
			console.log('\n⚠️ Vendors with invalid categories:');
			invalidVendors.forEach((item) => {
				console.log(
					`   ${item.vendor}: [${item.invalidCategories.join(', ')}]`
				);
			});
		} else {
			console.log('✅ All vendors have valid categories');
		}
	} catch (error) {
		console.error('💥 Verification failed:', error.message);
	} finally {
		mongoose.connection.close();
	}
};

if (require.main === module) {
	verifyData();
}

module.exports = { verifyData };
