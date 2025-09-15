// scripts/fixVendorRoles.js
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Vendor = require('./models/Vendor');

const fixVendorRoles = async () => {
	try {
		await mongoose.connect(process.env.MONGODB_URI);

		console.log('🔍 Checking vendor roles...');

		// Find users who should be vendors but aren't
		const vendors = await Vendor.find({});

		for (const vendor of vendors) {
			// Check if corresponding user exists
			const user = await User.findOne({ firebaseUid: vendor.firebaseUid });

			if (user && user.role !== 'vendor') {
				console.log(
					`🔧 Fixing role for user ${user.email}: ${user.role} -> vendor`
				);
				await User.updateOne(
					{ firebaseUid: vendor.firebaseUid },
					{ role: 'vendor' }
				);
			}

			// Ensure vendor role is set correctly
			if (vendor.role !== 'vendor') {
				console.log(`🔧 Fixing vendor role for ${vendor.email}`);
				await Vendor.updateOne({ _id: vendor._id }, { role: 'vendor' });
			}
		}

		console.log('✅ Vendor roles fixed successfully');
		process.exit(0);
	} catch (error) {
		console.error('❌ Error fixing vendor roles:', error);
		process.exit(1);
	}
};

// Run if called directly
if (require.main === module) {
	fixVendorRoles();
}

module.exports = fixVendorRoles;
