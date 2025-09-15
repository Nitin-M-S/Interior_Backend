require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const Vendor = require('./models/Vendor');
const Category = require('./models/Category');
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
const https = require('https');

// Enhanced sample products data with more variety
const sampleProductsData = [
	{
		category: 'Modular Kitchen',
		products: [
			{
				name: 'Modern L-Shaped Modular Kitchen',
				shortDescription:
					'Contemporary L-shaped kitchen with island counter and premium appliances',
				fullDescription:
					'A complete modular kitchen solution featuring sleek cabinets, granite countertops, and modern appliances. Perfect for urban homes with optimized storage and workflow.',
				priceRange: { min: 180000, max: 350000 },
				features: [
					'Soft-close drawers',
					'Built-in appliances',
					'LED lighting',
					'Granite countertop',
					'Modular design',
					'Water-resistant finish',
				],
				materialsUsed: [
					'Marine plywood',
					'Granite',
					'Stainless steel hardware',
				],
				durationEstimate: '15-20 days',
				consultationFee: 2500,
				thumbnailImage:
					'https://images.pexels.com/photos/2089698/pexels-photo-2089698.jpeg',
				galleryImages: [
					'https://images.pexels.com/photos/2089698/pexels-photo-2089698.jpeg',
					'https://images.pexels.com/photos/1090638/pexels-photo-1090638.jpeg',
				],
				tags: ['modular', 'kitchen', 'modern', 'l-shaped', 'premium'],
			},
			{
				name: 'Traditional Style Modular Kitchen',
				shortDescription:
					'Classic modular kitchen with wooden finish and traditional elements',
				fullDescription:
					'Beautiful traditional kitchen design with warm wood tones, classic styling, and spacious storage solutions.',
				priceRange: { min: 220000, max: 400000 },
				features: [
					'Wooden finish',
					'Traditional hardware',
					'Spacious storage',
					'Classic design',
				],
				materialsUsed: [
					'Solid wood',
					'Traditional brass hardware',
					'Natural stone',
				],
				durationEstimate: '18-25 days',
				consultationFee: 3000,
				thumbnailImage:
					'https://images.pexels.com/photos/1090638/pexels-photo-1090638.jpeg',
				galleryImages: [
					'https://images.pexels.com/photos/1090638/pexels-photo-1090638.jpeg',
				],
				tags: ['traditional', 'kitchen', 'wooden', 'classic', 'spacious'],
			},
		],
	},
	{
		category: 'Living Room',
		products: [
			{
				name: 'Contemporary Living Room Design',
				shortDescription:
					'Modern living room with minimalist furniture and neutral color palette',
				fullDescription:
					'Sleek contemporary living room featuring comfortable seating, entertainment unit, and artistic lighting with premium finishes.',
				priceRange: { min: 150000, max: 300000 },
				features: [
					'Modular seating',
					'Entertainment center',
					'Ambient lighting',
					'Storage solutions',
					'Premium upholstery',
				],
				materialsUsed: ['Premium fabric', 'Engineered wood', 'Metal accents'],
				durationEstimate: '12-18 days',
				consultationFee: 2000,
				thumbnailImage:
					'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg',
				galleryImages: [
					'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg',
					'https://images.pexels.com/photos/1571453/pexels-photo-1571453.jpeg',
				],
				tags: [
					'contemporary',
					'living room',
					'minimalist',
					'modern',
					'comfortable',
				],
			},
		],
	},
	{
		category: 'Master Bedroom',
		products: [
			{
				name: 'Luxury Master Bedroom Suite',
				shortDescription:
					'Elegant master bedroom with king-size bed, walk-in closet, and seating area',
				fullDescription:
					'Complete master bedroom transformation with custom furniture, premium materials, and sophisticated design elements.',
				priceRange: { min: 200000, max: 450000 },
				features: [
					'King-size bed',
					'Walk-in closet',
					'Seating area',
					'Premium lighting',
					'Custom storage',
					'Luxury finishes',
				],
				materialsUsed: ['Solid wood', 'Premium upholstery', 'Italian marble'],
				durationEstimate: '20-30 days',
				consultationFee: 3500,
				thumbnailImage:
					'https://images.pexels.com/photos/1454806/pexels-photo-1454806.jpeg',
				galleryImages: [
					'https://images.pexels.com/photos/1454806/pexels-photo-1454806.jpeg',
				],
				tags: ['luxury', 'master bedroom', 'custom', 'premium', 'elegant'],
			},
		],
	},
	{
		category: 'Bathroom',
		products: [
			{
				name: 'Modern Spa-Style Bathroom',
				shortDescription:
					'Luxurious bathroom with modern fixtures and spa-like amenities',
				fullDescription:
					'Transform your bathroom into a personal spa with premium fixtures, rainfall shower, and elegant finishes.',
				priceRange: { min: 120000, max: 280000 },
				features: [
					'Rainfall shower',
					'Modern fixtures',
					'Premium tiles',
					'LED mirror',
					'Heated floors',
					'Smart controls',
				],
				materialsUsed: ['Ceramic tiles', 'Glass panels', 'Chrome fixtures'],
				durationEstimate: '10-15 days',
				consultationFee: 2200,
				thumbnailImage:
					'https://images.pexels.com/photos/1910472/pexels-photo-1910472.jpeg',
				galleryImages: [
					'https://images.pexels.com/photos/1910472/pexels-photo-1910472.jpeg',
				],
				tags: ['spa', 'bathroom', 'modern', 'luxury', 'fixtures'],
			},
		],
	},
];

const TEMP_DIR = path.join(__dirname, 'temp-product-images');

// Utility functions
const createTempDirectory = () => {
	if (!fs.existsSync(TEMP_DIR)) {
		fs.mkdirSync(TEMP_DIR, { recursive: true });
		console.log('✅ Created temp directory for product images');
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

		https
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

const uploadImageToCloudinary = async (imagePath, folder = 'products') => {
	try {
		const result = await cloudinary.uploader.upload(imagePath, {
			folder: folder,
			transformation: [
				{ width: 800, height: 600, crop: 'fill' },
				{ quality: 'auto' },
			],
		});
		console.log(`☁️ Uploaded to Cloudinary: ${result.public_id}`);
		return result.secure_url;
	} catch (error) {
		console.error('❌ Cloudinary upload error:', error);
		throw error;
	}
};

const createDemoVendor = async () => {
	try {
		// Check if vendor already exists
		let vendor = await Vendor.findOne({ email: 'demo@interiordesign.com' });

		if (!vendor) {
			vendor = new Vendor({
				firebaseUid: 'demo-vendor-' + Date.now(),
				name: 'Premium Interior Solutions',
				email: 'demo@interiordesign.com',
				phone: '+919876543210',
				title: 'Senior Interior Designer',
				professionType: 'Interior Designer',
				license: 'ID-LICENSE-2024-001',
				about:
					'Professional interior designer with 10+ years of experience specializing in modern and traditional home designs. Expert in residential projects.',
				credentials: [
					'Certified Interior Designer',
					'NKBA Member',
					'10+ Years Experience',
					'Award Winner 2023',
				],
				location: {
					city: 'Mumbai',
					state: 'Maharashtra',
					pincode: '400001',
				},
				categories: [
					'Modular Kitchen',
					'Living Room',
					'Master Bedroom',
					'Bathroom',
				],
				status: 'active',
				isVerified: true,
				rating: 4.5,
				reviewCount: 25,
			});

			await vendor.save();
			console.log('✅ Created demo vendor successfully');
			console.log(`   📧 Email: ${vendor.email}`);
			console.log(`   🆔 ID: ${vendor._id}`);
		} else {
			console.log('ℹ️ Demo vendor already exists');
		}

		return vendor;
	} catch (error) {
		console.error('❌ Failed to create demo vendor:', error.message);
		throw error;
	}
};

const processProductImages = async (
	productData,
	productIndex,
	categoryIndex
) => {
	const images = {
		thumbnailImage: '',
		galleryImages: [],
	};

	try {
		// Process thumbnail image
		if (productData.thumbnailImage) {
			const thumbnailFilename = `product-${categoryIndex}-${productIndex}-thumbnail.jpg`;
			const thumbnailPath = await downloadImage(
				productData.thumbnailImage,
				thumbnailFilename
			);
			images.thumbnailImage = await uploadImageToCloudinary(
				thumbnailPath,
				'products/thumbnails'
			);
			fs.unlinkSync(thumbnailPath); // Clean up local file
		}

		// Process gallery images
		if (productData.galleryImages && productData.galleryImages.length > 0) {
			for (let i = 0; i < productData.galleryImages.length; i++) {
				const galleryFilename = `product-${categoryIndex}-${productIndex}-gallery-${i}.jpg`;
				const galleryPath = await downloadImage(
					productData.galleryImages[i],
					galleryFilename
				);
				const cloudinaryUrl = await uploadImageToCloudinary(
					galleryPath,
					'products/gallery'
				);
				images.galleryImages.push(cloudinaryUrl);
				fs.unlinkSync(galleryPath); // Clean up local file
			}
		}
	} catch (error) {
		console.error(
			`⚠️ Failed to process images for product ${productData.name}:`,
			error.message
		);
		// Continue with default images if upload fails
	}

	return images;
};

const seedProducts = async () => {
	try {
		console.log('🌱 Starting product seeding process...\n');

		// Connect to MongoDB
		await mongoose.connect(process.env.MONGODB_URI);
		console.log('✅ Connected to MongoDB');

		// Configure Cloudinary
		cloudinary.config({
			cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
			api_key: process.env.CLOUDINARY_API_KEY,
			api_secret: process.env.CLOUDINARY_API_SECRET,
		});
		console.log('☁️ Cloudinary configured');

		// Get actual categories from database
		const categories = await Category.find({ isActive: true }).sort({
			title: 1,
		});
		console.log(`📂 Found ${categories.length} categories`);
		console.log(
			'📋 Available categories:',
			categories.map((cat) => cat.title)
		);

		if (categories.length === 0) {
			throw new Error(
				'No categories found. Please run seedCategories.js first.'
			);
		}

		// Create demo vendor
		const demoVendor = await createDemoVendor();

		// Create temp directory for image processing
		createTempDirectory();

		// Process sample products data
		const allProducts = [];
		let totalProductsCreated = 0;

		for (
			let categoryIndex = 0;
			categoryIndex < sampleProductsData.length;
			categoryIndex++
		) {
			const categoryData = sampleProductsData[categoryIndex];

			// Find matching category in database
			const dbCategory = categories.find(
				(cat) => cat.title === categoryData.category
			);

			if (!dbCategory) {
				console.log(
					`⚠️ Category "${categoryData.category}" not found in database, skipping...`
				);
				continue;
			}

			console.log(`\n🏗️ Processing products for category: ${dbCategory.title}`);

			for (
				let productIndex = 0;
				productIndex < categoryData.products.length;
				productIndex++
			) {
				const productData = categoryData.products[productIndex];

				try {
					console.log(`   📦 Processing: ${productData.name}`);

					// Process images
					const images = await processProductImages(
						productData,
						productIndex,
						categoryIndex
					);

					// Create product
					const product = new Product({
						name: productData.name,
						category: dbCategory.title, // Use exact category title from database
						vendorId: demoVendor._id,
						vendorName: demoVendor.name,
						shortDescription: productData.shortDescription,
						fullDescription: productData.fullDescription,
						priceRange: {
							min: productData.priceRange.min,
							max: productData.priceRange.max,
							currency: 'INR',
						},
						features: productData.features,
						materialsUsed: productData.materialsUsed || [],
						durationEstimate: productData.durationEstimate,
						consultationFee: productData.consultationFee || 0,
						thumbnailImage: images.thumbnailImage,
						galleryImages: images.galleryImages,
						serviceAvailability: 'Weekdays',
						location: {
							serviceableAreas: ['Mumbai', 'Pune', 'Thane', 'Nashik'],
							cities: ['Mumbai', 'Pune'],
						},
						rating: (Math.random() * 2 + 3).toFixed(1), // 3.0 to 5.0
						reviewCount: Math.floor(Math.random() * 15) + 5, // 5 to 20 reviews
						status: 'active',
						tags: productData.tags || [
							dbCategory.title.toLowerCase(),
							'interior design',
						],
						customizablePackages: true,
						exclusions: ['Transportation', 'Electrical work', 'Plumbing'],
						productFeatures: productData.features,
					});

					allProducts.push(product);
					totalProductsCreated++;
					console.log(`   ✅ Prepared: ${product.name}`);
				} catch (error) {
					console.error(
						`   ❌ Failed to process ${productData.name}:`,
						error.message
					);
				}
			}
		}

		// Create additional products for remaining categories
		const processedCategories = sampleProductsData.map((cat) => cat.category);
		const remainingCategories = categories.filter(
			(cat) => !processedCategories.includes(cat.title)
		);

		if (remainingCategories.length > 0) {
			console.log(`\n🔧 Creating basic products for remaining categories...`);

			for (const category of remainingCategories) {
				// Create 2 basic products for each remaining category
				for (let i = 0; i < 2; i++) {
					const product = new Product({
						name: `Premium ${category.title} Design ${i + 1}`,
						category: category.title,
						vendorId: demoVendor._id,
						vendorName: demoVendor.name,
						shortDescription: `Professional ${category.title.toLowerCase()} design service with modern aesthetics and quality materials`,
						fullDescription: `Complete ${category.title.toLowerCase()} design solution including planning, 3D visualization, material selection, and expert execution. Our experienced team ensures quality delivery within the promised timeline.`,
						priceRange: {
							min: Math.floor(Math.random() * 50000) + 50000, // 50k - 100k
							max: Math.floor(Math.random() * 150000) + 150000, // 150k - 300k
							currency: 'INR',
						},
						features: [
							'3D Design Visualization',
							'Premium Materials',
							'Expert Installation',
							'Quality Assurance',
							'Timely Delivery',
							'Post-Installation Support',
						],
						materialsUsed: [
							'Premium quality materials',
							'Eco-friendly options',
							'Branded hardware',
						],
						durationEstimate: `${Math.floor(Math.random() * 20) + 10} days`,
						consultationFee: Math.floor(Math.random() * 3000) + 1500,
						serviceAvailability: 'Weekdays',
						location: {
							serviceableAreas: ['Mumbai', 'Pune', 'Thane'],
							cities: ['Mumbai', 'Pune'],
						},
						rating: (Math.random() * 2 + 3).toFixed(1),
						reviewCount: Math.floor(Math.random() * 10) + 2,
						status: 'active',
						tags: [
							category.title.toLowerCase(),
							'premium',
							'modern',
							'interior design',
						],
						customizablePackages: true,
					});

					allProducts.push(product);
					totalProductsCreated++;
				}
				console.log(`   ✅ Created basic products for: ${category.title}`);
			}
		}

		// Save all products to database
		console.log(`\n💾 Saving ${allProducts.length} products to database...`);
		const savedProducts = await Product.insertMany(allProducts);
		console.log(`✅ Successfully saved ${savedProducts.length} products`);

		// Update vendor with product references
		await Vendor.findByIdAndUpdate(demoVendor._id, {
			$push: { products: { $each: savedProducts.map((p) => p._id) } },
		});

		// Display final summary
		console.log('\n📊 Product Seeding Summary:');
		console.log(`   👤 Vendors created: 1`);
		console.log(`   📦 Products created: ${savedProducts.length}`);
		console.log(`   📂 Categories used: ${categories.length}`);
		console.log(
			`   🖼️ Images processed: ${
				savedProducts.filter((p) => p.thumbnailImage).length
			} thumbnails, ${savedProducts.reduce(
				(sum, p) => sum + p.galleryImages.length,
				0
			)} gallery images`
		);

		// Verify category-product distribution
		console.log('\n📈 Products per category:');
		for (const category of categories) {
			const productCount = await Product.countDocuments({
				category: category.title,
				status: 'active',
			});
			console.log(`   ${category.title}: ${productCount} products`);
		}

		console.log('\n🎉 Product seeding completed successfully!');
		console.log('\n🔗 Next steps:');
		console.log('   1. Test the products API: GET /api/products');
		console.log('   2. Verify images are accessible in Cloudinary');
		console.log('   3. Check vendor dashboard for created products');
	} catch (error) {
		console.error('💥 Product seeding failed:', error.message);
		console.error('Full error:', error);
	} finally {
		cleanupTempDirectory();
		mongoose.connection.close();
	}
};

// Run the script
if (require.main === module) {
	seedProducts();
}

module.exports = { seedProducts, createDemoVendor };
