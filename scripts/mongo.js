// MongoDB Script to Assign All Platform Categories to All Vendors
const { MongoClient } = require('mongodb');

const updateAllVendorsWithPlatformCategories = async () => {
	// ✅ Replace with your actual MongoDB URI
	const mongoURI = process.env.MONGO_URI; // e.g., 'mongodb://localhost:27017/your_database' or MongoDB Atlas URI

	const client = new MongoClient(mongoURI);

	try {
		console.log('🔗 Connecting to MongoDB...');
		await client.connect();

		const db = client.db(); // Uses database from URI
		console.log('✅ Connected to MongoDB');

		// Step 1: Get all platform categories
		const platformCategories = await db
			.collection('categories')
			.find({
				categoryType: 'platform',
				isActive: true,
			})
			.toArray();

		const platformCategoryTitles = platformCategories.map((cat) => cat.title);

		console.log('🔍 Found platform categories:', platformCategoryTitles);
		console.log('📊 Total platform categories:', platformCategoryTitles.length);

		// Step 2: Get all vendors
		const vendors = await db.collection('vendors').find({}).toArray();
		console.log('📊 Total vendors found:', vendors.length);

		// Step 3: Update each vendor to have all platform categories
		let updatedCount = 0;
		let errorCount = 0;

		for (const vendor of vendors) {
			try {
				// Combine existing categories with all platform categories (remove duplicates)
				const existingCategories = vendor.categories || [];
				const allCategories = [
					...new Set([...existingCategories, ...platformCategoryTitles]),
				];

				// Update vendor
				const result = await db.collection('vendors').updateOne(
					{ _id: vendor._id },
					{
						$set: {
							categories: allCategories,
							updatedAt: new Date(),
						},
					}
				);

				if (result.modifiedCount > 0) {
					updatedCount++;
					console.log(`✅ Updated vendor: ${vendor.name} (${vendor.email})`);
					console.log(`   - Previous categories: ${existingCategories.length}`);
					console.log(`   - New categories: ${allCategories.length}`);
				}
			} catch (error) {
				errorCount++;
				console.error(
					`❌ Error updating vendor ${vendor.name}:`,
					error.message
				);
			}
		}

		console.log('\n===== SUMMARY =====');
		console.log(`✅ Successfully updated: ${updatedCount} vendors`);
		console.log(`❌ Errors: ${errorCount}`);
		console.log(
			`📊 Total platform categories assigned: ${platformCategoryTitles.length}`
		);
		console.log('🎉 All vendors now have access to all platform categories!');

		// Step 4: Verify the update
		const verificationResult = await db.collection('vendors').countDocuments({
			categories: { $in: platformCategoryTitles },
		});

		console.log(
			`\n🔍 Verification: ${verificationResult} vendors now have platform categories`
		);
	} catch (error) {
		console.error('❌ MongoDB operation error:', error);
	} finally {
		await client.close();
		console.log('🔌 MongoDB connection closed');
	}
};

// Run the script
updateAllVendorsWithPlatformCategories();
