const mongoose = require('mongoose');
const Product = require('./models/Product');
const Category = require('./models/Category');
require('dotenv').config();

const categoryMapping = {
	// Old product categories -> New category titles
	'Kitchen Design': 'Modular Kitchen',
	Kitchen: 'Modular Kitchen',
	'Living Room Design': 'Living Room',
	'Bedroom Design': 'Master Bedroom',
	Bedroom: 'Master Bedroom',
	'Bathroom Design': 'Bathroom',
	'Office Design': 'Study Room',
	'Full Home Design': 'Living Room', // Default fallback
	Consultation: 'Living Room', // Default fallback
	Office: 'Study Room',
};

const fixProductCategories = async () => {
	try {
		await mongoose.connect(process.env.MONGODB_URI);
		console.log('✅ Connected to MongoDB');

		// Get all valid category titles
		const validCategories = await Category.find({}).select('title');
		const validTitles = validCategories.map((cat) => cat.title);
		console.log('📂 Valid categories:', validTitles);

		// Get all products
		const products = await Product.find({});
		console.log(`📦 Found ${products.length} products to check`);

		let fixedCount = 0;

		for (const product of products) {
			const oldCategory = product.category;
			let newCategory = oldCategory;

			// Check if category needs mapping
			if (categoryMapping[oldCategory]) {
				newCategory = categoryMapping[oldCategory];
			} else if (!validTitles.includes(oldCategory)) {
				// If not in mapping and not valid, use default
				newCategory = 'Living Room';
			}

			// Update if changed
			if (newCategory !== oldCategory) {
				await Product.findByIdAndUpdate(product._id, {
					category: newCategory,
				});
				console.log(
					`✅ Fixed "${product.name}": "${oldCategory}" → "${newCategory}"`
				);
				fixedCount++;
			}
		}

		console.log(`\n🎉 Fixed ${fixedCount} product categories`);
	} catch (error) {
		console.error('❌ Fix failed:', error.message);
	} finally {
		mongoose.connection.close();
	}
};

if (require.main === module) {
	fixProductCategories();
}

module.exports = { fixProductCategories };
