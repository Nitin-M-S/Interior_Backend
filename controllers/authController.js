const User = require('../models/User');
const Vendor = require('../models/Vendor');
const Admin = require('../models/Admin');
const FirebaseService = require('../services/firebaseService');
const { uploadImage } = require('../config/cloudinary');
const jwt = require('jsonwebtoken');
require('dotenv').config();
console.log('JWT_SECRET loaded:', process.env.JWT_SECRET ? 'YES' : 'NO');

const register = async (req, res) => {
	try {
		const { firebaseToken, role, userType, ...userData } = req.body;

		const token = firebaseToken;
		const finalUserType = userType || role || 'user';

		console.log('Registration request:', {
			email: userData.email,
			hasToken: !!token,
			userType: finalUserType,
			authProvider: userData.authProvider,
		});

		// Verify Firebase token
		const decodedToken = await FirebaseService.verifyIdToken(token);
		const { uid, email, name, picture } = decodedToken;

		// Check if user already exists
		const existingUser =
			finalUserType === 'vendor'
				? await Vendor.findOne({ firebaseUid: uid })
				: finalUserType === 'admin'
					? await Admin.findOne({ firebaseUid: uid })
					: await User.findOne({ firebaseUid: uid });

		if (existingUser) {
			return res.status(409).json({
				success: false,
				message: 'User already exists',
				user: existingUser,
			});
		}

		let newUser;
		const baseUserData = {
			firebaseUid: uid,
			name: userData.name || name || decodedToken.name,
			email: email || userData.email,
			profileImage: picture || userData.profileImage || '',
			isVerified: decodedToken.email_verified || false,
			authProvider: userData.authProvider || 'email', // Track auth method
		};

		// Handle phone number based on auth provider
		if (
			userData.authProvider === 'google' ||
			userData.authProvider === 'apple'
		) {
			// For OAuth users, phone is optional
			if (userData.phone && userData.phone.trim() !== '') {
				baseUserData.phone = userData.phone;
			}
			// Don't set phone field if not provided for OAuth users
		} else {
			// For email users, phone is required
			if (!userData.phone || userData.phone.trim() === '') {
				return res.status(400).json({
					success: false,
					message: 'Phone number is required for email registration',
				});
			}
			baseUserData.phone = userData.phone;
		}

		if (finalUserType === 'vendor') {
			newUser = new Vendor({
				...baseUserData,
				title: userData.title,
				professionType: userData.professionType,
				license: userData.license,
				about: userData.about,
				location: userData.location || {
					city: userData.city,
					state: userData.state,
					pincode: userData.pincode,
				},
				categories: userData.categories || [],
				status: 'pending',
			});
		} else if (finalUserType === 'admin') {
			newUser = new Admin({
				...baseUserData,
				permissions: userData.permissions || ['read'],
			});
		} else {
			// Default to regular user
			newUser = new User({
				...baseUserData,
				city: userData.city,
				state: userData.state,
				pincode: userData.pincode,
				address: userData.address,
			});
		}

		await newUser.save();

		// Set custom claims in Firebase
		await FirebaseService.setCustomClaims(uid, {
			role: finalUserType,
			userId: newUser._id.toString(),
		});

		console.log('✅ User registered successfully:', newUser.email);

		res.status(201).json({
			success: true,
			message: 'User registered successfully',
			user: newUser,
			token: token,
		});
	} catch (error) {
		console.error('Registration error:', error);
		res.status(500).json({
			success: false,
			message: 'Registration failed',
			error: error.message,
		});
	}
};

const login = async (req, res) => {
	try {
		// Fix: Match frontend field names
		const { firebaseToken, token } = req.body;

		// Use firebaseToken if available, fallback to token
		const finalToken = firebaseToken || token;

		console.log('Login request:', {
			email: req.body.email,
			hasToken: !!finalToken,
		});

		// Verify Firebase token
		const decodedToken = await FirebaseService.verifyIdToken(finalToken);
		const { uid, email } = decodedToken;

		// Find user in database
		let user =
			(await User.findOne({ firebaseUid: uid })) ||
			(await Vendor.findOne({ firebaseUid: uid })) ||
			(await Admin.findOne({ firebaseUid: uid }));

		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found. Please register first.',
				needsRegistration: true,
			});
		}

		// Update last login
		user.lastLoginAt = new Date();
		await user.save();

		// Populate user data based on type
		if (user.constructor.modelName === 'Vendor') {
			user = await Vendor.findById(user._id).populate('products reviews');
		} else if (user.constructor.modelName === 'User') {
			user = await User.findById(user._id).populate('favorites reviews');
		}

		console.log('✅ Login successful:', user.email);

		res.json({
			success: true,
			message: 'Login successful',
			user: user,
			token: finalToken,
		});
	} catch (error) {
		console.error('Login error:', error);
		res.status(401).json({
			success: false,
			message: 'Authentication failed',
			error: error.message,
		});
	}
};

const logout = async (req, res) => {
	try {
		res.json({
			success: true,
			message: 'Logout successful',
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: 'Logout failed',
			error: error.message,
		});
	}
};

const getProfile = async (req, res) => {
	try {
		const { uid } = req.user;

		let user =
			(await User.findOne({ firebaseUid: uid })) ||
			(await Vendor.findOne({ firebaseUid: uid })) ||
			(await Admin.findOne({ firebaseUid: uid }));

		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found',
			});
		}

		if (user.constructor.modelName === 'Vendor') {
			user = await Vendor.findById(user._id)
				.populate('products')
				.populate('reviews');
		} else if (user.constructor.modelName === 'User') {
			user = await User.findById(user._id)
				.populate('favorites')
				.populate('reviews');
		}

		res.json({
			success: true,
			user,
		});
	} catch (error) {
		console.error('Get profile error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to fetch profile',
			error: error.message,
		});
	}
};

const updateVendorProfile = async (req, res) => {
	try {
		const { firebaseToken, token, ...updateData } = req.body;
		const finalToken = firebaseToken || token;

		const decodedToken = await FirebaseService.verifyIdToken(finalToken);
		const { uid } = decodedToken;

		console.log('Updating vendor profile for UID:', uid);

		const vendor = await Vendor.findOne({ firebaseUid: uid });

		if (!vendor) {
			return res.status(404).json({
				success: false,
				message: 'Vendor profile not found',
			});
		}

		vendor.name = updateData.name || vendor.name;
		vendor.title = updateData.title || vendor.title;
		vendor.email = updateData.email || vendor.email;
		vendor.phone = updateData.phone || vendor.phone;
		vendor.professionType = updateData.professionType || vendor.professionType;
		vendor.license = updateData.license || vendor.license;
		vendor.about = updateData.about || vendor.about;

		if (updateData.location) {
			vendor.location = {
				...vendor.location,
				city: updateData.location.city || vendor.location?.city,
				state: updateData.location.state || vendor.location?.state,
				pincode: updateData.location.pincode || vendor.location?.pincode,
			};
		}

		vendor.updatedAt = new Date();
		await vendor.save();

		console.log('✅ Vendor updated successfully');

		res.status(200).json({
			success: true,
			message: 'Profile updated successfully',
			vendor: vendor,
		});
	} catch (error) {
		console.error('❌ Vendor profile update error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to update profile',
			error: error.message,
		});
	}
};
const completeVendorRegistration = async (req, res) => {
	try {
		console.log('📝 Completing vendor registration:', req.body);
		console.log('📸 Received files:', req.files);

		const vendorData = req.body;

		// Validate required fields
		if (!vendorData.firebaseUid || !vendorData.email || !vendorData.name) {
			return res.status(400).json({
				success: false,
				message: 'Missing required fields',
			});
		}

		// Check if vendor already exists
		const existingVendor = await Vendor.findOne({
			firebaseUid: vendorData.firebaseUid,
		});

		if (existingVendor) {
			return res.status(400).json({
				success: false,
				message: 'Vendor profile already exists',
			});
		}

		// Process images
		const images = {
			profileImage: '',
			coverImage: '',
			portfolio: [],
		};

		// ✅ FIX: Handle uploaded files first
		if (req.files) {
			console.log('📤 Processing uploaded files...');

			// Handle uploaded profile image
			if (req.files.profileImage?.[0]) {
				try {
					const profileResult = await uploadImage(
						req.files.profileImage[0].buffer,
						'vendor-profiles'
					);
					images.profileImage = profileResult.secure_url || profileResult.url;
					console.log('✅ Profile image uploaded:', images.profileImage);
				} catch (error) {
					console.error('❌ Profile image upload error:', error);
				}
			}

			// Handle cover image
			if (req.files.coverImage?.[0]) {
				try {
					const coverResult = await uploadImage(
						req.files.coverImage[0].buffer,
						'vendor-covers'
					);
					images.coverImage = coverResult.secure_url || coverResult.url;
					console.log('✅ Cover image uploaded:', images.coverImage);
				} catch (error) {
					console.error('❌ Cover image upload error:', error);
				}
			}
		}

		// ✅ FIX: Handle Google profile photo URL ONLY if no profile image was uploaded
		if (
			!images.profileImage &&
			vendorData.googlePhotoURL &&
			vendorData.authProvider === 'google'
		) {
			try {
				console.log(
					'📥 Processing Google profile photo:',
					vendorData.googlePhotoURL
				);

				// Fetch Google photo and upload to Cloudinary
				const fetch = (await import('node-fetch')).default;
				const response = await fetch(vendorData.googlePhotoURL);

				if (response.ok) {
					const buffer = await response.buffer();
					const profileResult = await uploadImage(buffer, 'vendor-profiles');
					images.profileImage = profileResult.secure_url || profileResult.url;
					console.log(
						'✅ Google profile photo saved to Cloudinary:',
						images.profileImage
					);
				} else {
					console.warn('⚠️ Failed to fetch Google photo, using URL directly');
					images.profileImage = vendorData.googlePhotoURL;
				}
			} catch (downloadError) {
				console.error(
					'⚠️ Failed to process Google photo, using URL directly:',
					downloadError
				);
				images.profileImage = vendorData.googlePhotoURL;
			}
		}

		// Process arrays
		const processArray = (fieldName) => {
			const result = [];
			if (vendorData[fieldName]) {
				if (Array.isArray(vendorData[fieldName])) {
					result.push(...vendorData[fieldName]);
				} else {
					let index = 0;
					while (vendorData[`${fieldName}[${index}]`]) {
						result.push(vendorData[`${fieldName}[${index}]`]);
						index++;
					}
				}
			}
			return result;
		};

		// Create vendor
		console.log('🖼️ Final images object:', images);

		const newVendor = new Vendor({
			firebaseUid: vendorData.firebaseUid,
			title: vendorData.title || 'Professional',
			name: vendorData.name,
			email: vendorData.email,
			phone: vendorData.phone || '',
			professionType: vendorData.professionType || 'Interior Designer',
			license: vendorData.license || 'N/A',
			about: vendorData.about || 'Professional interior design services',
			location: {
				city: vendorData.city || '',
				pincode: vendorData.pincode || '',
			},
			categories: processArray('categories'),
			credentials: processArray('credentials'),
			projectTypes: processArray('projectTypes'),
			styles: processArray('styles'),
			businessHighlights: processArray('businessHighlights'),
			languages: processArray('languages'),
			budgetLevel: vendorData.budgetLevel || 'Medium',
			images: images, // ✅ This will now include processed Google photo
			role: 'vendor',
			status: 'active',
			isVerified: true,
		});

		const savedVendor = await newVendor.save();
		console.log('✅ Vendor created with images:', savedVendor.images);

		// Generate JWT token
		const token = jwt.sign(
			{
				uid: savedVendor.firebaseUid,
				role: 'vendor',
				vendorId: savedVendor._id,
			},
			process.env.JWT_SECRET,
			{ expiresIn: '30d' }
		);

		res.status(201).json({
			success: true,
			message: 'Vendor registration completed successfully',
			data: {
				vendor: savedVendor,
				token: token,
			},
		});
	} catch (error) {
		console.error('❌ Complete registration error:', error);
		res.status(500).json({
			success: false,
			message: 'Failed to complete registration',
			error: error.message,
		});
	}
};

module.exports = {
	register,
	login,
	logout,
	getProfile,
	updateVendorProfile,
	completeVendorRegistration,
};
