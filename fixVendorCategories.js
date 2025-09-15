const mongoose = require('mongoose');
const Vendor = require('./models/Vendor');
const Category = require('./models/Category');
require('dotenv').config();

const vendorCategoryMapping = {
	Kitchen: 'Modular Kitchen',
	Office: 'Study Room',
	Bedroom: 'Master Bedroom',
	'Living Room': 'Living Room', // Already correct
	'Dining Room': 'Dining Room', // Already correct
	'Pooja Room': 'Pooja Room', // Already correct
};

const fixVendorCategories = async () => {
	try {
		await mongoose.connect(process.env.MONGODB_URI);
		console.log('✅ Connected to MongoDB');

		const validCategories = await Category.find({}).select('title');
		const validTitles = validCategories.map((cat) => cat.title);

		const vendors = await Vendor.find({});
		console.log(`👤 Found ${vendors.length} vendors to check`);

		let fixedCount = 0;

		for (const vendor of vendors) {
			let categoriesChanged = false;
			const newCategories = vendor.categories.map((oldCat) => {
				if (vendorCategoryMapping[oldCat]) {
					categoriesChanged = true;
					return vendorCategoryMapping[oldCat];
				} else if (validTitles.includes(oldCat)) {
					return oldCat; // Already valid
				} else {
					categoriesChanged = true;
					return 'Living Room'; // Default fallback
				}
			});

			if (categoriesChanged) {
				await Vendor.findByIdAndUpdate(vendor._id, {
					categories: newCategories,
				});
				console.log(
					`✅ Fixed "${vendor.name}": ${vendor.categories} → ${newCategories}`
				);
				fixedCount++;
			}
		}

		console.log(`\n🎉 Fixed ${fixedCount} vendor categories`);
	} catch (error) {
		console.error('❌ Fix failed:', error.message);
	} finally {
		mongoose.connection.close();
	}
};

if (require.main === module) {
	fixVendorCategories();
}

module.exports = { fixVendorCategories };
