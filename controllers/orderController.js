const Order = require('../models/Order');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');

const createOrder = async (req, res) => {
	try {
		const user = await User.findOne({ firebaseUid: req.user.uid });
		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		const order = new Order({
			...req.body,
			userId: user._id,
		});

		await order.save();

		// Update user's orders array
		user.orders.push(order._id);
		await user.save();

		res.status(201).json({
			message: 'Order created successfully',
			order,
		});
	} catch (error) {
		res.status(500).json({ message: 'Server error', error: error.message });
	}
};

// Add other order-related functions here
module.exports = { createOrder /* other functions */ };
