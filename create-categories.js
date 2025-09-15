// create-categories-fixed.js
function generateSlug(title) {
	return title
		.toLowerCase()
		.replace(/[^a-z0-9\s]/g, '') // Remove special characters
		.replace(/\s+/g, '-') // Replace spaces with hyphens
		.trim();
}

const vendorId = ObjectId('687277216c65341f9eaffe57');
const vendorName = 'Aman Kumar';
const firebaseUid = 'cPK9l6z6YEerC7ohByRoS4kTk6H2';

const categories = [
	{
		title: 'Living Room Design',
		description:
			'Modern and traditional living room designs featuring comfortable seating arrangements, entertainment centers, and stylish décor elements.',
		type: 'room',
		parentCategory: '',
		imageUrl:
			'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=300&fit=crop',
		isActive: true,
		vendorId: vendorId,
		vendorName: vendorName,
		firebaseUid: firebaseUid,
		createdAt: new Date(),
		updatedAt: new Date(),
	},
	{
		title: 'Bedroom Design',
		description:
			'Peaceful and functional bedroom designs focusing on comfort, storage solutions, and creating a relaxing atmosphere for better sleep.',
		type: 'room',
		parentCategory: '',
		imageUrl:
			'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400&h=300&fit=crop',
		isActive: true,
		vendorId: vendorId,
		vendorName: vendorName,
		firebaseUid: firebaseUid,
		createdAt: new Date(),
		updatedAt: new Date(),
	},
	{
		title: 'Kitchen Design',
		description:
			'Efficient and beautiful kitchen layouts with modern appliances, smart storage solutions, and functional work triangles.',
		type: 'room',
		parentCategory: '',
		imageUrl:
			'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop',
		isActive: true,
		vendorId: vendorId,
		vendorName: vendorName,
		firebaseUid: firebaseUid,
		createdAt: new Date(),
		updatedAt: new Date(),
	},
	{
		title: 'Bathroom Design',
		description:
			'Spa-like bathroom designs with modern fixtures, efficient lighting, and luxurious amenities for daily comfort.',
		type: 'room',
		parentCategory: '',
		imageUrl:
			'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=400&h=300&fit=crop',
		isActive: true,
		vendorId: vendorId,
		vendorName: vendorName,
		firebaseUid: firebaseUid,
		createdAt: new Date(),
		updatedAt: new Date(),
	},
	{
		title: 'Dining Room Design',
		description:
			'Elegant dining spaces perfect for family meals and entertaining guests, featuring beautiful furniture and ambient lighting.',
		type: 'room',
		parentCategory: '',
		imageUrl:
			'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
		isActive: true,
		vendorId: vendorId,
		vendorName: vendorName,
		firebaseUid: firebaseUid,
		createdAt: new Date(),
		updatedAt: new Date(),
	},
	{
		title: 'Home Office Design',
		description:
			'Productive workspace designs that balance functionality with style, perfect for remote work and study areas.',
		type: 'room',
		parentCategory: '',
		imageUrl:
			'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=300&fit=crop',
		isActive: true,
		vendorId: vendorId,
		vendorName: vendorName,
		firebaseUid: firebaseUid,
		createdAt: new Date(),
		updatedAt: new Date(),
	},
	{
		title: 'Modern Style',
		description:
			'Clean lines, minimalist approach, and contemporary aesthetics with neutral colors and geometric shapes.',
		type: 'style',
		parentCategory: '',
		imageUrl:
			'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=300&fit=crop',
		isActive: true,
		vendorId: vendorId,
		vendorName: vendorName,
		firebaseUid: firebaseUid,
		createdAt: new Date(),
		updatedAt: new Date(),
	},
	{
		title: 'Traditional Style',
		description:
			'Classic design elements with rich colors, ornate details, and timeless furniture pieces that never go out of style.',
		type: 'style',
		parentCategory: '',
		imageUrl:
			'https://images.unsplash.com/photo-1567767292278-a4f21aa2d36e?w=400&h=300&fit=crop',
		isActive: true,
		vendorId: vendorId,
		vendorName: vendorName,
		firebaseUid: firebaseUid,
		createdAt: new Date(),
		updatedAt: new Date(),
	},
];

// Add slug to each category
const categoriesWithSlugs = categories.map((category) => ({
	...category,
	slug: generateSlug(category.title),
}));

// Insert categories
try {
	const result = db.categories.insertMany(categoriesWithSlugs);
	print(`✅ Successfully inserted ${result.insertedIds.length} categories`);
	print('Inserted category IDs:', Object.values(result.insertedIds));
} catch (error) {
	print('❌ Error inserting categories:', error);
}
