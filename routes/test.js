const express = require('express');
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');

const router = express.Router();

router.get('/vendors', async (req, res) => {
	try {
		const vendors = await Vendor.find().populate('products');
		res.json(vendors);
	} catch (error) {
		res.status(500).json({ error: error.message });
	}
});

router.get('/products', async (req, res) => {
	try {
		const products = await Product.find().populate('vendorId');
		res.json(products);
	} catch (error) {
		res.status(500).json({ error: error.message });
	}
});

// In your test routes file
router.post('/test/generate-id-token', async (req, res) => {
	try {
		const { email } = req.body;

		// Create custom token first
		const customToken = await admin.auth().createCustomToken(email, {
			email: email,
			email_verified: true,
		});

		// Use Firebase client SDK to exchange for ID token
		const response = await fetch(
			`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${process.env.FIREBASE_API_KEY}`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					token: customToken,
					returnSecureToken: true,
				}),
			}
		);

		const data = await response.json();

		res.json({
			idToken: data.idToken,
			email: email,
			message: 'ID Token generated successfully',
		});
	} catch (error) {
		res.status(500).json({ error: error.message });
	}
});

module.exports = router;
