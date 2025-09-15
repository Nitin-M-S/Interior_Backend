// createAdmin.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const readline = require('readline');
require('dotenv').config();

// Admin Schema (create this file if it doesn't exist)
const adminSchema = new mongoose.Schema({
	name: {
		type: String,
		required: true,
		trim: true,
	},
	email: {
		type: String,
		required: true,
		unique: true,
		lowercase: true,
		trim: true,
	},
	password: {
		type: String,
		required: true,
		minlength: 6,
	},
	role: {
		type: String,
		enum: ['admin', 'superadmin'],
		default: 'admin',
	},
	isActive: {
		type: Boolean,
		default: true,
	},
	lastLogin: {
		type: Date,
	},
	createdAt: {
		type: Date,
		default: Date.now,
	},
	updatedAt: {
		type: Date,
		default: Date.now,
	},
});

// Pre-save middleware to hash password
adminSchema.pre('save', async function (next) {
	if (!this.isModified('password')) return next();

	try {
		const salt = await bcrypt.genSalt(12);
		this.password = await bcrypt.hash(this.password, salt);
		next();
	} catch (error) {
		next(error);
	}
});

// Method to check password
adminSchema.methods.comparePassword = async function (candidatePassword) {
	return await bcrypt.compare(candidatePassword, this.password);
};

const Admin = mongoose.model('Admin', adminSchema);

// Create readline interface
const rl = readline.createInterface({
	input: process.stdin,
	output: process.stdout,
});

const question = (query) =>
	new Promise((resolve) => rl.question(query, resolve));

async function createAdmin() {
	try {
		// Connect to MongoDB
		await mongoose.connect(
			process.env.MONGODB_URI || 'mongodb://localhost:27017/interior-design',
			{
				useNewUrlParser: true,
				useUnifiedTopology: true,
			}
		);

		console.log('✅ Connected to MongoDB');

		// Get admin details from user input
		console.log('\n🔧 Creating Admin User...\n');

		const name = await question('Enter admin name: ');
		const email = await question('Enter admin email: ');
		const password = await question('Enter admin password (min 6 chars): ');
		const role =
			(await question('Enter admin role (admin/superadmin) [admin]: ')) ||
			'admin';

		// Validate inputs
		if (!name || !email || !password) {
			console.log('❌ All fields are required!');
			process.exit(1);
		}

		if (password.length < 6) {
			console.log('❌ Password must be at least 6 characters long!');
			process.exit(1);
		}

		if (!['admin', 'superadmin'].includes(role)) {
			console.log('❌ Role must be either "admin" or "superadmin"!');
			process.exit(1);
		}

		// Check if admin already exists
		const existingAdmin = await Admin.findOne({ email });
		if (existingAdmin) {
			console.log('❌ Admin with this email already exists!');
			process.exit(1);
		}

		// Create admin
		const admin = new Admin({
			name,
			email,
			password,
			role,
		});

		await admin.save();

		console.log('\n✅ Admin created successfully!');
		console.log('📋 Admin Details:');
		console.log(`   Name: ${admin.name}`);
		console.log(`   Email: ${admin.email}`);
		console.log(`   Role: ${admin.role}`);
		console.log(`   Created: ${admin.createdAt}`);
		console.log(`   ID: ${admin._id}`);

		process.exit(0);
	} catch (error) {
		console.error('❌ Error creating admin:', error.message);
		process.exit(1);
	} finally {
		rl.close();
	}
}

// Handle process termination
process.on('SIGINT', () => {
	console.log('\n👋 Goodbye!');
	rl.close();
	process.exit(0);
});

// Run the script
createAdmin();
