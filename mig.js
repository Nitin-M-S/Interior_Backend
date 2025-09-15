const mongoose = require('mongoose');
require('dotenv').config();

// Import your Category model
const Category = require('./models/Category');

const connectDB = async () => {
	try {
		await mongoose.connect(
			process.env.MONGODB_URI || 'mongodb://localhost:27017/your_db_name',
			{
				useNewUrlParser: true,
				useUnifiedTopology: true,
			}
		);
		console.log('✅ MongoDB connected successfully');
	} catch (error) {
		console.error('❌ MongoDB connection failed:', error.message);
		process.exit(1);
	}
};

const migrateCategoriesData = async () => {
	try {
		console.log('🔄 Starting category migration...');

		// Update all existing categories that don't have categoryType set
		const result = await Category.updateMany(
			{
				categoryType: { $exists: false }, // Categories without categoryType field
			},
			{
				$set: {
					categoryType: 'platform',
					isGlobal: true,
					createdBy: null,
					vendorId: null,
				},
			}
		);

		console.log(
			`✅ Migrated ${result.modifiedCount} categories to platform type`
		);

		// Also update any categories with null categoryType
		const nullResult = await Category.updateMany(
			{ categoryType: null },
			{
				$set: {
					categoryType: 'platform',
					isGlobal: true,
					createdBy: null,
					vendorId: null,
				},
			}
		);

		console.log(
			`✅ Updated ${nullResult.modifiedCount} categories with null categoryType`
		);

		// Verify the migration
		const totalCategories = await Category.countDocuments({});
		const platformCategories = await Category.countDocuments({
			categoryType: 'platform',
		});

		console.log(`📊 Migration Summary:`);
		console.log(`   Total categories: ${totalCategories}`);
		console.log(`   Platform categories: ${platformCategories}`);
	} catch (error) {
		console.error('❌ Migration failed:', error);
	} finally {
		// Close the connection
		await mongoose.connection.close();
		console.log('🔐 Database connection closed');
		process.exit(0);
	}
};

// Run the migration
const runMigration = async () => {
	await connectDB();
	await migrateCategoriesData();
};

runMigration();
