require('dotenv').config();

const mongoose = require('mongoose');
const User = require('./models/User');
const Vendor = require('./models/Vendor');
const Product = require('./models/Product');
const Review = require('./models/Review');

mongoose.connect(process.env.MONGODB_URI);
const sampleUsers = [
	{
		firebaseUid: 'user1_uid',
		name: 'Riya Mehta',
		email: 'riya@gmail.com',
		phone: '9876543210',
		profileImage:
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
		gender: 'Female',
		dob: new Date('1995-11-20'),
		address: '123, MG Road, Koramangala',
		city: 'Bangalore',
		state: 'Karnataka',
		pincode: '560034',
		country: 'India',
		role: 'user',
		isVerified: true,
		status: 'active',
	},
	{
		firebaseUid: 'user2_uid',
		name: 'Arjun Singh',
		email: 'arjun@gmail.com',
		phone: '9876543211',
		profileImage:
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
		gender: 'Male',
		dob: new Date('1988-05-15'),
		address: '456, Sector 14, Gurgaon',
		city: 'Gurgaon',
		state: 'Haryana',
		pincode: '122001',
		country: 'India',
		role: 'user',
		isVerified: true,
		status: 'active',
	},
	{
		firebaseUid: 'user3_uid',
		name: 'Priya Sharma',
		email: 'priya@gmail.com',
		phone: '9876543212',
		profileImage:
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
		gender: 'Female',
		dob: new Date('1992-08-25'),
		address: '789, Bandra West, Mumbai',
		city: 'Mumbai',
		state: 'Maharashtra',
		pincode: '400050',
		country: 'India',
		role: 'user',
		isVerified: true,
		status: 'active',
	},
];

const sampleVendors = [
	{
		firebaseUid: 'vendor1_uid',
		title: 'Sundar Interiors',
		name: 'Raj Kumar',
		email: 'raj@sundarinteriors.com',
		phone: '+91 98765 43210',
		professionType: 'Interior Designer',
		rating: 4.8,
		reviewCount: 45,
		license: 'ID-KA-2019-001',
		about:
			'Sundar Interiors is a Bangalore-based interior design studio blending Vastu principles, traditional Indian craftsmanship, and contemporary functionality.',
		credentials: [
			'Certified Interior Designer - National Institute of Interior Design',
			'Vastu Shastra Consultant Certification',
			'Member - Indian Institute of Interior Designers',
		],
		location: {
			pincode: '560034',
			city: 'Bangalore',
			state: 'Karnataka',
			geo: { latitude: 12.9716, longitude: 77.5946 },
		},
		categories: ['Kitchen', 'Living Room', 'Bedroom', 'Pooja Room'],
		projectTypes: ['Residential', 'Commercial'],
		styles: ['Traditional', 'Contemporary', 'Modern'],
		businessHighlights: [
			'12+ years of experience',
			'Vastu-compliant designs',
			'200+ completed projects',
			'Sustainable materials focus',
		],
		languages: ['English', 'Hindi', 'Kannada'],
		budgetLevel: 'Medium',
		images: {
			profileImage:
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			coverImage:
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			portfolio: [
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			],
		},
		status: 'active',
		isVerified: true,
	},
	{
		firebaseUid: 'vendor2_uid',
		title: 'Modern Spaces Delhi',
		name: 'Priya Sharma',
		email: 'priya@modernspaces.com',
		phone: '+91 98876 54321',
		professionType: 'Architect',
		rating: 4.6,
		reviewCount: 32,
		license: 'AR-DL-2020-005',
		about:
			'Modern Spaces specializes in contemporary urban living solutions with minimalist aesthetics and smart space utilization.',
		credentials: [
			'B.Arch from Delhi School of Architecture',
			'LEED Certified Professional',
			'Member - Council of Architecture',
		],
		location: {
			pincode: '110001',
			city: 'Delhi',
			state: 'Delhi',
			geo: { latitude: 28.7041, longitude: 77.1025 },
		},
		categories: ['Office', 'Living Room', 'Kitchen', 'Bedroom'],
		projectTypes: ['Residential', 'Commercial', 'Industrial'],
		styles: ['Modern', 'Minimalist', 'Contemporary'],
		businessHighlights: [
			'8+ years experience',
			'Smart home integration',
			'Eco-friendly designs',
			'Urban space optimization',
		],
		languages: ['English', 'Hindi'],
		budgetLevel: 'High',
		images: {
			profileImage:
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			coverImage:
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			portfolio: [
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			],
		},
		status: 'active',
		isVerified: true,
	},
	{
		firebaseUid: 'vendor3_uid',
		title: 'Heritage Designs Mumbai',
		name: 'Vikram Patel',
		email: 'vikram@heritagedesigns.com',
		phone: '+91 99887 76543',
		professionType: 'Interior Designer',
		rating: 4.9,
		reviewCount: 67,
		license: 'ID-MH-2018-012',
		about:
			'Heritage Designs brings together the rich cultural heritage of India with modern functionality in luxury residential projects.',
		credentials: [
			'M.Des Interior Design from NIFT Mumbai',
			'Traditional Crafts Certification',
			'Member - Institute of Indian Interior Designers',
		],
		location: {
			pincode: '400001',
			city: 'Mumbai',
			state: 'Maharashtra',
			geo: { latitude: 19.076, longitude: 72.8777 },
		},
		categories: ['Living Room', 'Dining Room', 'Bedroom', 'Pooja Room'],
		projectTypes: ['Residential'],
		styles: ['Traditional', 'Indian', 'Contemporary'],
		businessHighlights: [
			'15+ years experience',
			'Luxury residential specialist',
			'Traditional craftsmanship',
			'Antique furniture curation',
		],
		languages: ['English', 'Hindi', 'Marathi', 'Gujarati'],
		budgetLevel: 'High',
		images: {
			profileImage:
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			coverImage:
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			portfolio: [
				'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			],
		},
		status: 'active',
		isVerified: true,
	},
];

const sampleProducts = [
	{
		name: 'Modern Modular Kitchen Design',
		category: 'Kitchen',
		vendorName: 'Sundar Interiors',
		priceRange: { min: 150000, max: 300000, currency: 'INR' },
		shortDescription:
			'Contemporary modular kitchen with smart storage solutions and premium finishes.',
		fullDescription:
			'This modern modular kitchen design combines functionality with aesthetics. Features include soft-close drawers, granite countertops, chimney with designer hood, built-in appliances, and ample storage with intelligent space utilization. Perfect for modern Indian homes.',
		thumbnailImage:
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
		galleryImages: [
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
		],
		features: [
			'2D/3D Design Planning',
			'Modular Cabinets',
			'Granite Countertop',
			'Chimney Installation',
			'Electrical Work',
			'1 Year Warranty',
		],
		exclusions: ['Appliances cost', 'Electrical materials', 'Plumbing work'],
		serviceAvailability: 'Weekdays',
		consultationFee: 2000,
		customizablePackages: true,
		materialsUsed: ['Marine Plywood', 'Granite', 'Stainless Steel', 'Laminate'],
		dimensions: { length: 300, width: 200, height: 240, unit: 'cm' },
		durationEstimate: '3-4 weeks',
		availableColors: ['White', 'Walnut Brown', 'Charcoal Grey'],
		productFeatures: ['Modular', 'Space-Saving', 'Easy Maintenance'],
		tags: ['modern', 'kitchen', 'modular', 'contemporary'],
		location: {
			serviceableAreas: ['Karnataka', 'Tamil Nadu'],
			cities: ['Bangalore', 'Chennai', 'Mysore'],
		},
		rating: 4.7,
		reviewCount: 23,
		status: 'active',
		views: 145,
	},
	{
		name: 'Minimalist Living Room Setup',
		category: 'Living Room',
		vendorName: 'Modern Spaces Delhi',
		priceRange: { min: 80000, max: 200000, currency: 'INR' },
		shortDescription:
			'Clean, minimalist living room design with smart furniture and neutral color palette.',
		fullDescription:
			'A sophisticated minimalist living room design that maximizes space and natural light. Features include modular seating, built-in entertainment unit, ambient lighting, and carefully curated décor pieces that create a serene and clutter-free environment.',
		thumbnailImage:
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
		galleryImages: [
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
		],
		features: [
			'Space Planning',
			'Modular Furniture',
			'Ambient Lighting',
			'TV Unit Design',
			'Color Consultation',
			'Styling & Décor',
		],
		exclusions: ['Furniture cost', 'Electronics', 'Artwork'],
		serviceAvailability: 'Weekends',
		consultationFee: 3000,
		customizablePackages: true,
		materialsUsed: ['Engineered Wood', 'Metal', 'Glass', 'Fabric'],
		dimensions: { length: 400, width: 350, height: 280, unit: 'cm' },
		durationEstimate: '2-3 weeks',
		availableColors: ['White', 'Grey', 'Beige'],
		productFeatures: ['Minimalist', 'Modern', 'Space-Efficient'],
		tags: ['minimalist', 'living-room', 'modern', 'urban'],
		location: {
			serviceableAreas: ['Delhi', 'Haryana', 'Uttar Pradesh'],
			cities: ['Delhi', 'Gurgaon', 'Noida', 'Faridabad'],
		},
		rating: 4.5,
		reviewCount: 18,
		status: 'active',
		views: 89,
	},
	{
		name: 'Traditional Indian Bedroom Suite',
		category: 'Bedroom',
		vendorName: 'Heritage Designs Mumbai',
		priceRange: { min: 120000, max: 400000, currency: 'INR' },
		shortDescription:
			'Elegant traditional bedroom with handcrafted furniture and ethnic textile accents.',
		fullDescription:
			'An exquisite traditional Indian bedroom design featuring handcrafted wooden furniture, rich textiles, and authentic Indian art pieces. The design incorporates traditional motifs with modern comfort, creating a serene retreat that celebrates Indian heritage.',
		thumbnailImage:
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
		galleryImages: [
			'https://images.pexels.com/photos/3797991/pexels-photo-3797991.jpeg',
		],
		features: [
			'Handcrafted Furniture',
			'Traditional Textiles',
			'Ambient Lighting',
			'Storage Solutions',
			'Vastu Compliant Layout',
			'Custom Artwork',
		],
		exclusions: ['Mattress & Bedding', 'Personal Items', 'Electronics'],
		serviceAvailability: 'Weekdays',
		consultationFee: 5000,
		customizablePackages: true,
		materialsUsed: ['Teak Wood', 'Brass', 'Cotton', 'Silk'],
		dimensions: { length: 350, width: 300, height: 260, unit: 'cm' },
		durationEstimate: '4-6 weeks',
		availableColors: ['Rich Brown', 'Golden', 'Deep Red'],
		productFeatures: ['Handcrafted', 'Traditional', 'Luxury'],
		tags: ['traditional', 'bedroom', 'indian', 'luxury', 'heritage'],
		location: {
			serviceableAreas: ['Maharashtra', 'Gujarat'],
			cities: ['Mumbai', 'Pune', 'Surat', 'Ahmedabad'],
		},
		rating: 4.8,
		reviewCount: 31,
		status: 'active',
		views: 203,
	},
];

// Sample Reviews Data
const sampleReviews = [
	{
		rating: 5,
		reviewText: 'Excellent quality and fast delivery. Will order again!',
		status: 'approved',
		isVerified: true,
	},
	{
		rating: 4,
		reviewText: 'Good service but could improve on timing.',
		status: 'approved',
		isVerified: true,
	},
	{
		rating: 5,
		reviewText: 'Amazing work! Highly recommend this designer.',
		status: 'approved',
		isVerified: true,
	},
];

async function populateDatabase() {
	try {
		console.log('Clearing existing data...');
		await User.deleteMany({});
		await Vendor.deleteMany({});
		await Product.deleteMany({});
		await Review.deleteMany({});

		console.log('Adding users...');
		const createdUsers = await User.insertMany(sampleUsers);
		console.log(`Added ${createdUsers.length} users`);

		console.log('Adding vendors...');
		const createdVendors = await Vendor.insertMany(sampleVendors);
		console.log(`Added ${createdVendors.length} vendors`);

		console.log('Adding products...');
		// Link products to vendors
		for (let i = 0; i < sampleProducts.length; i++) {
			const product = sampleProducts[i];
			const vendor = createdVendors[i];

			product.vendorId = vendor._id;
			product.vendorName = vendor.title;
		}

		const createdProducts = await Product.insertMany(sampleProducts);
		console.log(`Added ${createdProducts.length} products`);

		console.log('Adding reviews...');
		// Create reviews linking users, vendors, and products
		const reviewsToCreate = [];
		for (let i = 0; i < sampleReviews.length; i++) {
			const review = {
				...sampleReviews[i],
				userId: createdUsers[i]._id,
				vendorId: createdVendors[i]._id,
				productId: createdProducts[i]._id,
			};
			reviewsToCreate.push(review);
		}

		const createdReviews = await Review.insertMany(reviewsToCreate);
		console.log(`Added ${createdReviews.length} reviews`);

		// Update vendors with their products and reviews
		for (let i = 0; i < createdVendors.length; i++) {
			const vendor = createdVendors[i];
			const vendorProducts = createdProducts.filter(
				(p) => p.vendorId.toString() === vendor._id.toString()
			);
			const vendorReviews = createdReviews.filter(
				(r) => r.vendorId.toString() === vendor._id.toString()
			);

			vendor.products = vendorProducts.map((p) => p._id);
			vendor.reviews = vendorReviews.map((r) => r._id);
			await vendor.save();
		}

		// Update users with their reviews
		for (let i = 0; i < createdUsers.length; i++) {
			const user = createdUsers[i];
			const userReviews = createdReviews.filter(
				(r) => r.userId.toString() === user._id.toString()
			);

			user.reviews = userReviews.map((r) => r._id);
			await user.save();
		}

		// Update products with their reviews
		for (let i = 0; i < createdProducts.length; i++) {
			const product = createdProducts[i];
			const productReviews = createdReviews.filter(
				(r) => r.productId && r.productId.toString() === product._id.toString()
			);

			product.reviews = productReviews.map((r) => r._id);
			await product.save();
		}

		console.log('Database populated successfully!');
		console.log('Summary:');
		console.log(`- ${createdUsers.length} users created`);
		console.log(`- ${createdVendors.length} vendors created`);
		console.log(`- ${createdProducts.length} products created`);
		console.log(`- ${createdReviews.length} reviews created`);

		process.exit(0);
	} catch (error) {
		console.error('Error populating database:', error);
		process.exit(1);
	}
}

populateDatabase();
