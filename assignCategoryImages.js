require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const Category = require('./models/Category');

const assignCategoryImages = async () => {
	try {
		console.log('🖼️ Starting category image assignment process...\n');

		await mongoose.connect(process.env.MONGODB_URI);
		console.log('✅ Connected to MongoDB');

		// Get all categories with their images
		const categories = await Category.find({ isActive: true });
		const categoryImageMap = {};

		categories.forEach((cat) => {
			categoryImageMap[cat.title] = cat.imageUrl;
		});

		console.log('📂 Found categories:', Object.keys(categoryImageMap).length);

		// Get all products without images
		const productsWithoutImages = await Product.find({
			$or: [
				{ thumbnailImage: { $exists: false } },
				{ thumbnailImage: '' },
				{ thumbnailImage: null },
			],
		});

		console.log(
			`📦 Found ${productsWithoutImages.length} products without images`
		);

		let updatedCount = 0;

		// Assign category images to products without images
		for (const product of productsWithoutImages) {
			const categoryImage = categoryImageMap[product.category];

			if (categoryImage) {
				await Product.findByIdAndUpdate(product._id, {
					thumbnailImage: categoryImage,
				});

				console.log(
					`✅ Assigned image to: ${product.name} (${product.category})`
				);
				updatedCount++;
			} else {
				console.log(`⚠️ No category image found for: ${product.category}`);
			}
		}

		console.log(
			`\n🎉 Successfully updated ${updatedCount} products with category images`
		);

		// Verify results
		const totalProductsWithImages = await Product.countDocuments({
			thumbnailImage: { $ne: '', $exists: true, $ne: null },
		});

		console.log(
			`📊 Total products with images now: ${totalProductsWithImages}`
		);
	} catch (error) {
		console.error('❌ Image assignment failed:', error);
	} finally {
		mongoose.connection.close();
	}
};

// Run the script
if (require.main === module) {
	assignCategoryImages();
}

module.exports = { assignCategoryImages };
