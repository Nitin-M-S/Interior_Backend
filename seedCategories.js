const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

// Import models
const Category = require('./models/Category');

const TEMP_DIR = path.join(__dirname, 'temp-images');

// Categories data
const categories = [
	{
		title: 'Modular Kitchen',
		designs: 2738,
		imageUrl:
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Living Room',
		designs: 3142,
		imageUrl:
			'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Master Bedroom',
		designs: 2891,
		imageUrl:
			'https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Pooja Room',
		designs: 1456,
		imageUrl:
			'https://images.pexels.com/photos/1090638/pexels-photo-1090638.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Kids Room',
		designs: 1987,
		imageUrl:
			'https://images.pexels.com/photos/1648776/pexels-photo-1648776.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Dining Room',
		designs: 2345,
		imageUrl:
			'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Guest Bedroom',
		designs: 1582,
		imageUrl:
			'https://images.pexels.com/photos/271639/pexels-photo-271639.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Balcony',
		designs: 1342,
		imageUrl:
			'https://images.pexels.com/photos/1435618/pexels-photo-1435618.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Traditional Courtyard',
		designs: 1011,
		imageUrl:
			'https://images.pexels.com/photos/462235/pexels-photo-462235.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Wardrobe',
		designs: 1756,
		imageUrl:
			'https://images.pexels.com/photos/775219/pexels-photo-775219.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Study Room',
		designs: 1543,
		imageUrl:
			'https://images.pexels.com/photos/667838/pexels-photo-667838.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
	{
		title: 'Bathroom',
		designs: 2156,
		imageUrl:
			'https://images.pexels.com/photos/1571463/pexels-photo-1571463.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
	},
];

// Utility functions
const createTempDirectory = () => {
	if (!fs.existsSync(TEMP_DIR)) {
		fs.mkdirSync(TEMP_DIR, { recursive: true });
		console.log('✅ Created temp directory for images');
	}
};

const cleanupTempDirectory = () => {
	if (fs.existsSync(TEMP_DIR)) {
		fs.rmSync(TEMP_DIR, { recursive: true, force: true });
		console.log('🧹 Cleaned up temp directory');
	}
};

const downloadImage = (url, filename) => {
	return new Promise((resolve, reject) => {
		const filepath = path.join(TEMP_DIR, filename);
		const file = fs.createWriteStream(filepath);

		const protocol = url.startsWith('https') ? https : http;

		protocol
			.get(url, (response) => {
				if (response.statusCode !== 200) {
					reject(new Error(`Failed to download image: ${response.statusCode}`));
					return;
				}

				response.pipe(file);

				file.on('finish', () => {
					file.close();
					console.log(`📥 Downloaded: ${filename}`);
					resolve(filepath);
				});

				file.on('error', (err) => {
					fs.unlink(filepath, () => {});
					reject(err);
				});
			})
			.on('error', (err) => {
				reject(err);
			});
	});
};

// Updated seedCategoriesDirectly function
const seedCategoriesDirectly = async () => {
	console.log('🌱 Starting direct database seeding...\n');

	const mongoose = require('mongoose');
	const Category = require('./models/Category');
	const cloudinary = require('cloudinary').v2;

	try {
		// Connect to MongoDB
		await mongoose.connect(process.env.MONGODB_URI);
		console.log('✅ Connected to MongoDB');

		// Configure Cloudinary
		cloudinary.config({
			cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
			api_key: process.env.CLOUDINARY_API_KEY,
			api_secret: process.env.CLOUDINARY_API_SECRET,
		});
		console.log('✅ Configured Cloudinary');

		createTempDirectory();
		console.log('📥 Starting to process categories...\n');

		// Download and upload each category
		for (let i = 0; i < categories.length; i++) {
			const category = categories[i];
			const filename = `category-${i + 1}-${category.title
				.toLowerCase()
				.replace(/\s+/g, '-')}.jpg`;

			console.log(`📦 Processing: ${category.title}`);

			try {
				// Download image
				const filepath = await downloadImage(category.imageUrl, filename);

				console.log(`☁️ Uploading to Cloudinary: ${category.title}`);
				// Upload to Cloudinary
				const cloudinaryResult = await cloudinary.uploader.upload(filepath, {
					folder: 'categories',
					transformation: [
						{ width: 400, height: 300, crop: 'fill' },
						{ quality: 'auto' },
					],
				});

				// ✅ Generate slug from title
				const slug = category.title
					.toLowerCase()
					.replace(/[^a-zA-Z0-9\s]/g, '')
					.replace(/\s+/g, '-')
					.trim();

				console.log(`💾 Creating category in database: ${category.title}`);
				// Create category in database with slug
				const newCategory = new Category({
					title: category.title,
					slug: slug, // ✅ Added required slug field
					description: `Beautiful ${category.title.toLowerCase()} designs for modern homes`,
					imageUrl: cloudinaryResult.secure_url,
					type: 'room',
					displayOrder: i,
					isActive: true,
				});

				await newCategory.save();
				console.log(`✅ Created: ${category.title} (slug: ${slug})`);

				// Clean up local file
				fs.unlinkSync(filepath);
				console.log(`🗑️ Cleaned up temporary file\n`);
			} catch (error) {
				console.error(`❌ Failed to process ${category.title}:`, error.message);
				console.log(`⏭️ Continuing with next category...\n`);
			}
		}

		console.log('🎉 Direct seeding completed!');

		// Verify created categories
		const createdCategories = await Category.find({}).sort({ displayOrder: 1 });
		console.log(`\n📋 Created ${createdCategories.length} categories:`);
		createdCategories.forEach((cat, index) => {
			console.log(`   ${index + 1}. ${cat.title} (slug: ${cat.slug})`);
		});
	} catch (error) {
		console.error('💥 Direct seeding failed:', error.message);
	} finally {
		cleanupTempDirectory();
		mongoose.connection.close();
	}
};

// Run the script
if (require.main === module) {
	seedCategoriesDirectly();
}

module.exports = { seedCategoriesDirectly };
