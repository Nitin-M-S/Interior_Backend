const { createAdminUser } = require('./createAdmin');
const { seedCategoriesDirectly } = require('./seedCategories');

const setupProject = async () => {
	console.log('🚀 Setting up Interior Design project...\n');

	try {
		// Step 1: Create admin user
		console.log('👤 Creating admin user...');
		await createAdminUser();

		// Step 2: Seed categories
		console.log('\n🏗️ Seeding categories...');
		await seedCategoriesDirectly();

		console.log('\n🎉 Project setup completed successfully!');
		console.log('\n📋 What was created:');
		console.log('   ✅ Admin user for category management');
		console.log('   ✅ 12 interior design categories');
		console.log('   ✅ Images uploaded to Cloudinary');
		console.log('   ✅ Categories stored in MongoDB');

		console.log('\n🔗 Next steps:');
		console.log('   1. Update your FindPros component to fetch from API');
		console.log('   2. Create admin panel for category management');
		console.log('   3. Test the categories endpoint: GET /api/categories');
	} catch (error) {
		console.error('💥 Setup failed:', error.message);
		process.exit(1);
	}
};

if (require.main === module) {
	setupProject();
}

module.exports = { setupProject };
