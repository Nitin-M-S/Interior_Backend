// scripts/updateVendorCoordinates.js
require('dotenv').config();
const mongoose = require('mongoose');
const Vendor = require('./models/Vendor'); // Adjust path to your Vendor model

// **Geocoding Services Configuration**
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const OPENCAGE_API_KEY = process.env.OPENCAGE_API_KEY;

// **Enhanced geocoding function with multiple fallbacks**
const geocodeLocation = async (pincode) => {
	console.log(`🔍 Geocoding pincode: ${pincode}`);

	try {
		// **Option 1: Google Maps Geocoding API (Most Accurate)**
		if (GOOGLE_MAPS_API_KEY) {
			console.log(`   Trying Google Maps API...`);
			const response = await fetch(
				`https://maps.googleapis.com/maps/api/geocode/json?address=${pincode},India&key=${GOOGLE_MAPS_API_KEY}`
			);
			const data = await response.json();

			if (data.status === 'OK' && data.results.length > 0) {
				const location = data.results[0].geometry.location;
				console.log(`   ✅ Google Maps: ${location.lat}, ${location.lng}`);
				return {
					latitude: location.lat,
					longitude: location.lng,
					source: 'google_maps',
					address: data.results[0].formatted_address,
				};
			}
		}

		// **Option 2: OpenCage Geocoding API**
		if (OPENCAGE_API_KEY) {
			console.log(`   Trying OpenCage API...`);
			const response = await fetch(
				`https://api.opencagedata.com/geocode/v1/json?q=${pincode},India&key=${OPENCAGE_API_KEY}&limit=1`
			);
			const data = await response.json();

			if (data.results && data.results.length > 0) {
				const location = data.results[0].geometry;
				console.log(`   ✅ OpenCage: ${location.lat}, ${location.lng}`);
				return {
					latitude: location.lat,
					longitude: location.lng,
					source: 'opencage',
					address: data.results[0].formatted,
				};
			}
		}

		// **Option 3: PostalPinCode API (Free but limited)**
		console.log(`   Trying PostalPinCode API...`);
		const response = await fetch(
			`https://api.postalpincode.in/pincode/${pincode}`
		);
		const data = await response.json();

		if (data[0].Status === 'Success' && data[0].PostOffice.length > 0) {
			const postOffice = data[0].PostOffice[0];

			// **Manual coordinate mapping for major Indian cities**
			const cityCoordinates = {
				Mumbai: { lat: 19.076, lng: 72.8777 },
				Delhi: { lat: 28.7041, lng: 77.1025 },
				Bangalore: { lat: 12.9716, lng: 77.5946 },
				Bengaluru: { lat: 12.9716, lng: 77.5946 },
				Hyderabad: { lat: 17.385, lng: 78.4867 },
				Chennai: { lat: 13.0827, lng: 80.2707 },
				Kolkata: { lat: 22.5726, lng: 88.3639 },
				Pune: { lat: 18.5204, lng: 73.8567 },
				Ahmedabad: { lat: 23.0225, lng: 72.5714 },
				Jaipur: { lat: 26.9124, lng: 75.7873 },
				Surat: { lat: 21.1702, lng: 72.8311 },
				Lucknow: { lat: 26.8467, lng: 80.9462 },
				Kanpur: { lat: 26.4499, lng: 80.3319 },
				Nagpur: { lat: 21.1458, lng: 79.0882 },
				Indore: { lat: 22.7196, lng: 75.8577 },
				Thane: { lat: 19.2183, lng: 72.9781 },
				Bhopal: { lat: 23.2599, lng: 77.4126 },
				Visakhapatnam: { lat: 17.6868, lng: 83.2185 },
				Patna: { lat: 25.5941, lng: 85.1376 },
				Vadodara: { lat: 22.3072, lng: 73.1812 },
				Ghaziabad: { lat: 28.6692, lng: 77.4538 },
				Ludhiana: { lat: 30.901, lng: 75.8573 },
				Agra: { lat: 27.1767, lng: 78.0081 },
				Nashik: { lat: 19.9975, lng: 73.7898 },
				Faridabad: { lat: 28.4089, lng: 77.3178 },
				Meerut: { lat: 28.9845, lng: 77.7064 },
				Rajkot: { lat: 22.3039, lng: 70.8022 },
				Kalyan: { lat: 19.2437, lng: 73.1355 },
				Vasai: { lat: 19.4612, lng: 72.8054 },
				Varanasi: { lat: 25.3176, lng: 82.9739 },
				Srinagar: { lat: 34.0837, lng: 74.7973 },
				Aurangabad: { lat: 19.8762, lng: 75.3433 },
				Dhanbad: { lat: 23.7957, lng: 86.4304 },
				Amritsar: { lat: 31.634, lng: 74.8723 },
				Allahabad: { lat: 25.4358, lng: 81.8463 },
				Prayagraj: { lat: 25.4358, lng: 81.8463 },
				Gwalior: { lat: 26.2183, lng: 78.1828 },
				Jabalpur: { lat: 23.1815, lng: 79.9864 },
				Coimbatore: { lat: 11.0168, lng: 76.9558 },
				Madurai: { lat: 9.9252, lng: 78.1198 },
				Jodhpur: { lat: 26.2389, lng: 73.0243 },
				Kota: { lat: 25.2138, lng: 75.8648 },
				Chandigarh: { lat: 30.7333, lng: 76.7794 },
				Guwahati: { lat: 26.1445, lng: 91.7362 },
				110001: { lat: 28.6562, lng: 77.241 },
				110062: { lat: 28.4595, lng: 77.0266 },
			};

			const district = postOffice.District;
			const cityCoords =
				cityCoordinates[district] || cityCoordinates[postOffice.Block];

			if (cityCoords) {
				console.log(
					`   ✅ City mapping: ${cityCoords.lat}, ${cityCoords.lng} (${district})`
				);
				return {
					latitude: cityCoords.lat,
					longitude: cityCoords.lng,
					source: 'city_mapping',
					address: `${district}, ${postOffice.State}`,
				};
			}
		}

		throw new Error('All geocoding services failed');
	} catch (error) {
		console.error(`   ❌ Geocoding failed for ${pincode}:`, error.message);
		return null;
	}
};

// **Main function to update vendor coordinates**
const updateVendorCoordinates = async () => {
	try {
		console.log('🚀 Starting vendor coordinates update...');

		// **Connect to MongoDB**
		console.log('📊 Connecting to database...');
		await mongoose.connect(
			process.env.MONGODB_URI || process.env.DATABASE_URL,
			{
				useNewUrlParser: true,
				useUnifiedTopology: true,
			}
		);
		console.log('✅ Database connected successfully');

		// **Find vendors with missing or invalid coordinates**
		console.log('🔍 Finding vendors with missing coordinates...');
		const vendors = await Vendor.find({
			$or: [
				{ 'location.geo.coordinates': [0, 0] },
				{ 'location.geo.coordinates': { $exists: false } },
				{ 'location.geo.coordinates': null },
				{ 'location.geo.coordinates': [] },
			],
		}).select('name location');

		console.log(
			`📍 Found ${vendors.length} vendors needing coordinate updates`
		);

		if (vendors.length === 0) {
			console.log('✅ All vendors already have valid coordinates!');
			return;
		}

		let successCount = 0;
		let errorCount = 0;
		const errors = [];

		// **Process each vendor**
		for (let i = 0; i < vendors.length; i++) {
			const vendor = vendors[i];
			console.log(`\n🏢 Processing ${i + 1}/${vendors.length}: ${vendor.name}`);
			console.log(`   Pincode: ${vendor.location?.pincode}`);

			if (!vendor.location?.pincode) {
				console.log(`   ⚠️  No pincode found for ${vendor.name}`);
				errorCount++;
				errors.push({ vendor: vendor.name, error: 'No pincode' });
				continue;
			}

			try {
				const coordinates = await geocodeLocation(vendor.location.pincode);

				if (coordinates) {
					// **Update vendor coordinates**
					vendor.location.geo = {
						type: 'Point',
						coordinates: [coordinates.longitude, coordinates.latitude],
					};

					await vendor.save();
					successCount++;
					console.log(
						`   ✅ Updated ${vendor.name}: [${coordinates.longitude}, ${coordinates.latitude}] via ${coordinates.source}`
					);
				} else {
					errorCount++;
					errors.push({
						vendor: vendor.name,
						pincode: vendor.location.pincode,
						error: 'Geocoding failed',
					});
					console.log(`   ❌ Failed to geocode ${vendor.name}`);
				}

				// **Rate limiting - wait between requests**
				if (i < vendors.length - 1) {
					console.log('   ⏳ Waiting 1 second before next request...');
					await new Promise((resolve) => setTimeout(resolve, 1000));
				}
			} catch (error) {
				errorCount++;
				errors.push({
					vendor: vendor.name,
					pincode: vendor.location.pincode,
					error: error.message,
				});
				console.error(`   ❌ Error updating ${vendor.name}:`, error.message);
			}
		}

		// **Summary report**
		console.log('\n' + '='.repeat(50));
		console.log('📊 UPDATE SUMMARY');
		console.log('='.repeat(50));
		console.log(`✅ Successfully updated: ${successCount} vendors`);
		console.log(`❌ Failed updates: ${errorCount} vendors`);
		console.log(`📍 Total processed: ${vendors.length} vendors`);

		if (errors.length > 0) {
			console.log('\n❌ ERRORS:');
			errors.forEach((err, index) => {
				console.log(
					`   ${index + 1}. ${err.vendor} (${err.pincode || 'No pincode'}): ${
						err.error
					}`
				);
			});
		}

		console.log('\n🎉 Coordinate update process completed!');
	} catch (error) {
		console.error('❌ Script execution error:', error);
	} finally {
		// **Close database connection**
		console.log('🔌 Closing database connection...');
		await mongoose.connection.close();
		console.log('✅ Database connection closed');
		process.exit(0);
	}
};

// **Execute the script**
if (require.main === module) {
	updateVendorCoordinates();
}

module.exports = { updateVendorCoordinates, geocodeLocation };
