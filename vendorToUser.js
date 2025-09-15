// vendorToUser_fixed.js
// MongoDB Shell Script for Vendor-User Management (Atlas Compatible)
// Usage: load("vendorToUser_fixed.js")

print('='.repeat(60));
print('🚀 VENDOR-USER MANAGEMENT SCRIPT LOADED (ATLAS COMPATIBLE)');
print('='.repeat(60));

// ====================== CORE QUERY FUNCTIONS ======================

/**
 * Find vendors who are also users
 */
function findVendorsWhoAreUsers() {
	print('\n📊 Finding vendors who are also users...');

	const userFirebaseUids = db.users.distinct('firebaseUid');
	const vendorsWhoAreUsers = db.vendors.find({
		firebaseUid: { $in: userFirebaseUids },
	});

	return vendorsWhoAreUsers;
}

/**
 * Count vendors who are also users
 */
function countVendorsWhoAreUsers() {
	const userFirebaseUids = db.users.distinct('firebaseUid');
	const count = db.vendors.countDocuments({
		firebaseUid: { $in: userFirebaseUids },
	});

	print(`📈 Vendors who are also users: ${count}`);
	return count;
}

/**
 * Find vendors who are NOT users
 */
function findVendorsNotInUsers() {
	print('\n📊 Finding vendors who are NOT in users collection...');

	const userFirebaseUids = db.users.distinct('firebaseUid');
	const vendorsNotUsers = db.vendors.find({
		firebaseUid: { $nin: userFirebaseUids },
	});

	return vendorsNotUsers;
}

/**
 * Count vendors who are NOT users
 */
function countVendorsNotInUsers() {
	const userFirebaseUids = db.users.distinct('firebaseUid');
	const count = db.vendors.countDocuments({
		firebaseUid: { $nin: userFirebaseUids },
	});

	print(`📈 Vendors NOT in users collection: ${count}`);
	return count;
}

// ====================== DETAILED ANALYSIS FUNCTIONS ======================

/**
 * Get comprehensive statistics
 */
function getComprehensiveStats() {
	print('\n' + '='.repeat(50));
	print('📊 COMPREHENSIVE STATISTICS');
	print('='.repeat(50));

	const totalVendors = db.vendors.countDocuments({});
	const totalUsers = db.users.countDocuments({});
	const vendorsWhoAreUsers = countVendorsWhoAreUsers();
	const vendorsNotUsers = countVendorsNotInUsers();

	const stats = {
		totalVendors: totalVendors,
		totalUsers: totalUsers,
		vendorsWhoAreUsers: vendorsWhoAreUsers,
		vendorsNotInUsers: vendorsNotUsers,
		percentageVendorsWhoAreUsers: (
			(vendorsWhoAreUsers / totalVendors) *
			100
		).toFixed(2),
	};

	print(`📊 Total Vendors: ${stats.totalVendors}`);
	print(`👥 Total Users: ${stats.totalUsers}`);
	print(`✅ Vendors who are also Users: ${stats.vendorsWhoAreUsers}`);
	print(`❌ Vendors NOT in Users: ${stats.vendorsNotInUsers}`);
	print(
		`📈 Percentage of Vendors who are Users: ${stats.percentageVendorsWhoAreUsers}%`
	);

	return stats;
}

/**
 * Get detailed vendor-user analysis with aggregation
 */
function getDetailedAnalysis() {
	print('\n📊 Detailed Vendor-User Analysis...');

	const analysis = db.vendors.aggregate([
		{
			$lookup: {
				from: 'users',
				localField: 'firebaseUid',
				foreignField: 'firebaseUid',
				as: 'userMatch',
			},
		},
		{
			$project: {
				name: 1,
				email: 1,
				firebaseUid: 1,
				professionType: 1,
				status: 1,
				hasUserAccount: { $gt: [{ $size: '$userMatch' }, 0] },
				userRole: { $arrayElemAt: ['$userMatch.role', 0] },
				userStatus: { $arrayElemAt: ['$userMatch.status', 0] },
			},
		},
		{
			$facet: {
				summary: [
					{
						$group: {
							_id: '$hasUserAccount',
							count: { $sum: 1 },
						},
					},
				],
				withUserAccounts: [
					{ $match: { hasUserAccount: true } },
					{ $limit: 10 },
				],
				withoutUserAccounts: [
					{ $match: { hasUserAccount: false } },
					{ $limit: 10 },
				],
			},
		},
	]);

	return analysis;
}

// ====================== UTILITY FUNCTIONS ======================

/**
 * Validate database collections (Atlas Compatible)
 */
function validateCollections() {
	print('\n🔍 Validating database collections...');

	let validation = {
		hasUsers: false,
		hasVendors: false,
		userCount: 0,
		vendorCount: 0,
	};

	// Alternative way to check collections without listCollectionNames()
	try {
		validation.userCount = db.users.countDocuments({});
		validation.hasUsers = true;
		print(`✅ Users collection found: ${validation.userCount} documents`);
	} catch (error) {
		print('❌ Users collection not found or inaccessible');
		validation.hasUsers = false;
	}

	try {
		validation.vendorCount = db.vendors.countDocuments({});
		validation.hasVendors = true;
		print(`✅ Vendors collection found: ${validation.vendorCount} documents`);
	} catch (error) {
		print('❌ Vendors collection not found or inaccessible');
		validation.hasVendors = false;
	}

	return validation;
}

/**
 * Display results in a formatted table
 */
function displayResults(cursor, title = 'Results', limit = 10) {
	print(`\n📋 ${title}`);
	print('-'.repeat(80));

	let count = 0;
	cursor.forEach((doc) => {
		if (count < limit) {
			print(`${count + 1}. Name: ${doc.name || 'N/A'}`);
			print(`   Email: ${doc.email || 'N/A'}`);
			print(`   FirebaseUID: ${doc.firebaseUid || 'N/A'}`);
			print(`   Profession: ${doc.professionType || 'N/A'}`);
			print(`   Status: ${doc.status || 'N/A'}`);
			print('-'.repeat(40));
			count++;
		}
	});

	if (count === 0) {
		print('   No results found.');
	} else if (count === limit) {
		print(`   ... (showing first ${limit} results)`);
	}

	return count;
}

/**
 * Show sample documents
 */
function showSampleDocuments() {
	print('\n📄 Sample Documents:');
	print('-'.repeat(40));

	print('👤 Sample User:');
	const sampleUser = db.users.findOne();
	if (sampleUser) {
		printjson(sampleUser);
	} else {
		print('   No users found');
	}

	print('\n🏢 Sample Vendor:');
	const sampleVendor = db.vendors.findOne();
	if (sampleVendor) {
		printjson(sampleVendor);
	} else {
		print('   No vendors found');
	}
}

// ====================== MAIN EXECUTION FUNCTIONS ======================

/**
 * Run complete analysis
 */
function runCompleteAnalysis() {
	print('\n🚀 RUNNING COMPLETE VENDOR-USER ANALYSIS');
	print('='.repeat(60));

	// Validate collections
	const validation = validateCollections();
	if (!validation.hasUsers || !validation.hasVendors) {
		print('❌ Required collections not found. Aborting analysis.');
		return false;
	}

	// Get comprehensive statistics
	const stats = getComprehensiveStats();

	// Show vendors who are users
	print('\n📋 VENDORS WHO ARE ALSO USERS:');
	const vendorsWhoAreUsers = findVendorsWhoAreUsers();
	displayResults(vendorsWhoAreUsers, 'Vendors with User Accounts', 5);

	// Show vendors who are NOT users
	print('\n📋 VENDORS WHO ARE NOT USERS:');
	const vendorsNotUsers = findVendorsNotInUsers();
	displayResults(vendorsNotUsers, 'Vendors without User Accounts', 5);

	// Professional breakdown
	print('\n📊 PROFESSION TYPE BREAKDOWN:');
	const professionTypes = ['Interior Designer', 'Architect', 'Contractor'];
	professionTypes.forEach((profession) => {
		const count = db.vendors.countDocuments({
			professionType: profession,
			firebaseUid: { $in: db.users.distinct('firebaseUid') },
		});
		print(`   ${profession}: ${count} vendors who are also users`);
	});

	return stats;
}

/**
 * Quick check function
 */
function quickCheck() {
	print('\n⚡ QUICK CHECK');
	print('-'.repeat(30));

	const stats = getComprehensiveStats();

	if (stats.vendorsNotInUsers > 0) {
		print(
			`\n⚠️  WARNING: ${stats.vendorsNotInUsers} vendors are not in the users collection!`
		);
		print('   Consider running: showVendorsNotInUsers()');
	} else {
		print('\n✅ All vendors have corresponding user accounts!');
	}

	return stats;
}

/**
 * Show vendors not in users collection with details
 */
function showVendorsNotInUsers() {
	print('\n🔍 VENDORS NOT IN USERS COLLECTION:');
	print('='.repeat(50));

	const vendorsNotUsers = findVendorsNotInUsers();
	const count = displayResults(
		vendorsNotUsers,
		'Vendors Missing User Accounts',
		20
	);

	if (count > 0) {
		print('\n💡 RECOMMENDATION:');
		print('   These vendors should be added to the users collection');
		print('   to maintain data consistency.');
	}

	return count;
}

// ====================== HELP FUNCTION ======================

/**
 * List all available functions
 */
function showHelp() {
	print('\n📚 AVAILABLE FUNCTIONS:');
	print('='.repeat(50));
	print('🔍 Analysis Functions:');
	print('   • runCompleteAnalysis() - Full vendor-user analysis');
	print('   • quickCheck() - Quick statistics overview');
	print('   • getComprehensiveStats() - Detailed statistics');
	print('   • getDetailedAnalysis() - Advanced aggregation analysis');
	print('');
	print('📊 Query Functions:');
	print('   • findVendorsWhoAreUsers() - Vendors with user accounts');
	print('   • countVendorsWhoAreUsers() - Count vendors with user accounts');
	print('   • findVendorsNotInUsers() - Vendors without user accounts');
	print('   • countVendorsNotInUsers() - Count vendors without user accounts');
	print('   • showVendorsNotInUsers() - Display vendors missing user accounts');
	print('');
	print('🛠️ Utility Functions:');
	print('   • validateCollections() - Check database collections');
	print('   • showSampleDocuments() - Display sample documents');
	print('   • showHelp() - Show this help menu');
	print('');
	print('💡 Quick Start: runCompleteAnalysis()');
}

// ====================== AUTO-INITIALIZATION ======================

// Auto-run validation and show help
print('\n🔍 Initializing...');
validateCollections();
print('\n💡 Ready! Type showHelp() to see available functions.');
print('💡 Quick start: runCompleteAnalysis()');

// Export functions for easy access
this.findVendorsWhoAreUsers = findVendorsWhoAreUsers;
this.countVendorsWhoAreUsers = countVendorsWhoAreUsers;
this.findVendorsNotInUsers = findVendorsNotInUsers;
this.countVendorsNotInUsers = countVendorsNotInUsers;
this.getComprehensiveStats = getComprehensiveStats;
this.getDetailedAnalysis = getDetailedAnalysis;
this.runCompleteAnalysis = runCompleteAnalysis;
this.quickCheck = quickCheck;
this.showVendorsNotInUsers = showVendorsNotInUsers;
this.showHelp = showHelp;
this.validateCollections = validateCollections;
this.showSampleDocuments = showSampleDocuments;

print('✅ All functions loaded successfully!');
