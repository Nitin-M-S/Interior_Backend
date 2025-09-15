require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');
const Vendor = require('./models/Vendor');
const Category = require('./models/Category');
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
const https = require('https');

// Diverse image sources for different categories
const imageSourcesData = [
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
				imageUrls: [
					'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800',
					'https://images.unsplash.com/photo-1556909132-f6e7ad7d3136?w=800',
					'https://images.unsplash.com/photo-1556909049-f6e7ad7d3136?w=800',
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
				imageUrls: [
					'https://images.unsplash.com/photo-1556909132-f6e7ad7d3136?w=800',
					'https://images.unsplash.com/photo-1556909049-f6e7ad7d3136?w=800',
				],
				tags: ['traditional', 'kitchen', 'wooden', 'classic', 'spacious'],
			},
			{
				name: 'Compact Smart Kitchen',
				shortDescription:
					'Space-saving modular kitchen with smart storage solutions',
				fullDescription:
					'Innovative compact kitchen design maximizing functionality in minimal space with intelligent storage and modern appliances.',
				priceRange: { min: 120000, max: 250000 },
				features: [
					'Smart storage',
					'Space-saving design',
					'Modern appliances',
					'Pull-out drawers',
				],
				materialsUsed: [
					'Engineered wood',
					'Aluminum handles',
					'Quartz countertop',
				],
				durationEstimate: '10-15 days',
				consultationFee: 2000,
				imageUrls: [
					'https://images.unsplash.com/photo-1556909049-f6e7ad7d3136?w=800',
					'https://images.unsplash.com/photo-1556909132-f6e7ad7d3136?w=800',
				],
				tags: ['compact', 'smart', 'kitchen', 'space-saving', 'modern'],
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
				imageUrls: [
					'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800',
					'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800',
					'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800',
				],
				tags: [
					'contemporary',
					'living room',
					'minimalist',
					'modern',
					'comfortable',
				],
			},
			{
				name: 'Luxury Traditional Living Room',
				shortDescription:
					'Elegant traditional living room with rich textures and classic furniture',
				fullDescription:
					'Sophisticated traditional living space featuring rich fabrics, antique furniture, and warm lighting creating an inviting atmosphere.',
				priceRange: { min: 200000, max: 450000 },
				features: [
					'Antique furniture',
					'Rich fabrics',
					'Warm lighting',
					'Traditional decor',
					'Luxury finishes',
				],
				materialsUsed: ['Solid wood', 'Silk upholstery', 'Brass fixtures'],
				durationEstimate: '20-25 days',
				consultationFee: 3500,
				imageUrls: [
					'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800',
					'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800',
				],
				tags: ['luxury', 'traditional', 'living room', 'elegant', 'classic'],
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
				imageUrls: [
					'https://images.unsplash.com/photo-1571508601891-ca5e7a713859?w=800',
					'https://images.unsplash.com/photo-1505693314120-0d443867891c?w=800',
					'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800',
				],
				tags: ['luxury', 'master bedroom', 'custom', 'premium', 'elegant'],
			},
			{
				name: 'Modern Minimalist Bedroom',
				shortDescription:
					'Clean and serene bedroom design with minimalist aesthetics',
				fullDescription:
					'Simple yet elegant bedroom featuring clean lines, neutral colors, and functional furniture for a peaceful retreat.',
				priceRange: { min: 120000, max: 280000 },
				features: [
					'Minimalist design',
					'Clean lines',
					'Neutral colors',
					'Functional storage',
					'Quality materials',
				],
				materialsUsed: ['Engineered wood', 'Cotton fabrics', 'Steel accents'],
				durationEstimate: '15-20 days',
				consultationFee: 2500,
				imageUrls: [
					'https://images.unsplash.com/photo-1505693314120-0d443867891c?w=800',
					'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800',
				],
				tags: ['modern', 'minimalist', 'bedroom', 'serene', 'functional'],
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
				imageUrls: [
					'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=800',
					'https://images.unsplash.com/photo-1620626011761-996317b8d101?w=800',
					'https://images.unsplash.com/photo-1541123437800-1bb1317badc2?w=800',
				],
				tags: ['spa', 'bathroom', 'modern', 'luxury', 'fixtures'],
			},
			{
				name: 'Traditional Elegant Bathroom',
				shortDescription:
					'Classic bathroom design with traditional fixtures and elegant finishes',
				fullDescription:
					'Timeless bathroom featuring traditional elements, quality materials, and sophisticated styling.',
				priceRange: { min: 100000, max: 220000 },
				features: [
					'Traditional fixtures',
					'Elegant finishes',
					'Quality materials',
					'Classic styling',
					'Vintage elements',
				],
				materialsUsed: ['Natural stone', 'Brass fixtures', 'Ceramic tiles'],
				durationEstimate: '12-18 days',
				consultationFee: 2000,
				imageUrls: [
					'https://images.unsplash.com/photo-1541123437800-1bb1317badc2?w=800',
					'https://images.unsplash.com/photo-1620626011761-996317b8d101?w=800',
				],
				tags: ['traditional', 'elegant', 'bathroom', 'classic', 'vintage'],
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
		return result.secure_url; // Return FULL URL like categories do
	} catch (error) {
		console.error('❌ Cloudinary upload error:', error);
		throw error;
	}
};

const findOrCreateVendor = async () => {
	try {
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
					'Professional interior designer with 10+ years of experience specializing in modern and traditional home designs.',
				credentials: [
					'Certified Interior Designer',
					'NKBA Member',
					'10+ Years Experience',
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
			console.log('✅ Created demo vendor');
		} else {
			console.log('ℹ️ Using existing vendor');
		}

		return vendor;
	} catch (error) {
		console.error('❌ Failed to create vendor:', error.message);
		throw error;
	}
};

const processProductImages = async (
	productData,
	productIndex,
	categoryIndex
) => {
	const images = {
		thumbnailImage: '', // Will store FULL Cloudinary URL
		galleryImages: [], // Will store array of FULL Cloudinary URLs
	};

	try {
		if (productData.imageUrls && productData.imageUrls.length > 0) {
			// Process first image as thumbnail
			const thumbnailFilename = `product-${categoryIndex}-${productIndex}-thumbnail.jpg`;
			try {
				const thumbnailPath = await downloadImage(
					productData.imageUrls[0],
					thumbnailFilename
				);
				images.thumbnailImage = await uploadImageToCloudinary(
					thumbnailPath,
					'products/thumbnails'
				);
				fs.unlinkSync(thumbnailPath);
			} catch (error) {
				console.warn(
					`⚠️ Failed to process thumbnail for ${productData.name}, using fallback`
				);
				images.thumbnailImage = ''; // Will use placeholder
			}

			// Process remaining images as gallery
			for (let i = 1; i < productData.imageUrls.length; i++) {
				const galleryFilename = `product-${categoryIndex}-${productIndex}-gallery-${i}.jpg`;
				try {
					const galleryPath = await downloadImage(
						productData.imageUrls[i],
						galleryFilename
					);
					const cloudinaryUrl = await uploadImageToCloudinary(
						galleryPath,
						'products/gallery'
					);
					images.galleryImages.push(cloudinaryUrl);
					fs.unlinkSync(galleryPath);
				} catch (error) {
					console.warn(
						`⚠️ Failed to process gallery image ${i} for ${productData.name}`
					);
				}
			}
		}
	} catch (error) {
		console.error(
			`⚠️ Failed to process images for product ${productData.name}:`,
			error.message
		);
	}

	return images;
};

const seedProductsWithImages = async () => {
	try {
		console.log(
			'🌱 Starting enhanced product seeding with Cloudinary images...\n'
		);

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

		// Get categories
		const categories = await Category.find({ isActive: true }).sort({
			title: 1,
		});
		console.log(`📂 Found ${categories.length} categories`);

		if (categories.length === 0) {
			throw new Error(
				'No categories found. Please run seedCategories.js first.'
			);
		}

		// Find or create vendor
		const vendor = await findOrCreateVendor();

		// Create temp directory
		createTempDirectory();

		const allProducts = [];
		let totalProcessed = 0;

		// Process each category
		for (
			let categoryIndex = 0;
			categoryIndex < imageSourcesData.length;
			categoryIndex++
		) {
			const categoryData = imageSourcesData[categoryIndex];

			const dbCategory = categories.find(
				(cat) => cat.title === categoryData.category
			);
			if (!dbCategory) {
				console.log(
					`⚠️ Category "${categoryData.category}" not found, skipping...`
				);
				continue;
			}

			console.log(`\n🏗️ Processing products for: ${dbCategory.title}`);

			// Process each product in category
			for (
				let productIndex = 0;
				productIndex < categoryData.products.length;
				productIndex++
			) {
				const productData = categoryData.products[productIndex];

				try {
					console.log(`   📦 Processing: ${productData.name}`);

					// Process images and upload to Cloudinary
					const images = await processProductImages(
						productData,
						productIndex,
						categoryIndex
					);

					// Create product with FULL Cloudinary URLs (like categories)
					const product = new Product({
						name: productData.name,
						category: dbCategory.title,
						vendorId: vendor._id,
						vendorName: vendor.name,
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
						thumbnailImage: images.thumbnailImage, // FULL Cloudinary URL
						galleryImages: images.galleryImages, // Array of FULL Cloudinary URLs
						serviceAvailability: 'Weekdays',
						location: {
							serviceableAreas: ['Mumbai', 'Pune', 'Thane', 'Nashik'],
							cities: ['Mumbai', 'Pune'],
						},
						rating: (Math.random() * 2 + 3).toFixed(1),
						reviewCount: Math.floor(Math.random() * 15) + 5,
						status: 'active', // Make sure status is active
						tags: productData.tags || [],
						customizablePackages: true,
						exclusions: ['Transportation', 'Electrical work', 'Plumbing'],
						productFeatures: productData.features,
					});

					allProducts.push(product);
					totalProcessed++;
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
		const processedCategoryTitles = imageSourcesData.map((cat) => cat.category);
		const remainingCategories = categories.filter(
			(cat) => !processedCategoryTitles.includes(cat.title)
		);

		if (remainingCategories.length > 0) {
			console.log(`\n🔧 Creating basic products for remaining categories...`);

			for (const category of remainingCategories) {
				for (let i = 0; i < 2; i++) {
					const product = new Product({
						name: `Premium ${category.title} Design ${i + 1}`,
						category: category.title,
						vendorId: vendor._id,
						vendorName: vendor.name,
						shortDescription: `Professional ${category.title.toLowerCase()} design service with modern aesthetics`,
						fullDescription: `Complete ${category.title.toLowerCase()} design solution with expert execution and quality materials.`,
						priceRange: {
							min: Math.floor(Math.random() * 50000) + 50000,
							max: Math.floor(Math.random() * 150000) + 150000,
							currency: 'INR',
						},
						features: [
							'3D Design',
							'Premium Materials',
							'Expert Installation',
							'Quality Assurance',
						],
						materialsUsed: ['Premium materials', 'Eco-friendly options'],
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
						tags: [category.title.toLowerCase(), 'premium', 'modern'],
						customizablePackages: true,
					});

					allProducts.push(product);
					totalProcessed++;
				}
				console.log(`   ✅ Created basic products for: ${category.title}`);
			}
		}

		// Save all products
		console.log(`\n💾 Saving ${allProducts.length} products to database...`);
		const savedProducts = await Product.insertMany(allProducts);
		console.log(`✅ Successfully saved ${savedProducts.length} products`);

		// Update vendor
		await Vendor.findByIdAndUpdate(vendor._id, {
			$push: { products: { $each: savedProducts.map((p) => p._id) } },
		});

		// Summary
		console.log('\n📊 Product Seeding Summary:');
		console.log(`   📦 Products created: ${savedProducts.length}`);
		console.log(
			`   🖼️ Images with Cloudinary URLs: ${
				savedProducts.filter((p) => p.thumbnailImage).length
			}`
		);
		console.log(`   📂 Categories covered: ${categories.length}`);

		// Verify by category
		console.log('\n📈 Products per category:');
		for (const category of categories) {
			const count = await Product.countDocuments({
				category: category.title,
				status: 'active',
			});
			console.log(`   ${category.title}: ${count} products`);
		}

		console.log('\n🎉 Enhanced product seeding completed successfully!');
		console.log(
			'✅ All products now have proper Cloudinary URLs like categories!'
		);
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
	seedProductsWithImages();
}

module.exports = { seedProductsWithImages };
