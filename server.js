// server.js - UPDATED TO USE MERGED ADMIN ROUTES
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const connectDB = require('./config/database');
const firebaseConfig = require('./config/firebase');
const errorHandler = require('./middleware/errorHandler');

// Import route files
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const vendorRoutes = require('./routes/vendors');
const productRoutes = require('./routes/products');
const messageRoutes = require('./routes/messages');
const reviewRoutes = require('./routes/reviews');
const searchRoutes = require('./routes/search');
const categoryRoutes = require('./routes/categories');
const uploadRoutes = require('./routes/upload');
const dashboardRoutes = require('./routes/dashboard');
const testRoutes = require('./routes/test');
const postRoutes = require(`./routes/post`)

// ✅ MERGED: Single admin routes file
const adminRoutes = require('./routes/admin');

const fs = require('fs');
const path = require('path');

const app = express();

// Connect to MongoDB
connectDB();

// Initialize Firebase
firebaseConfig.initializeFirebase();

// Security middleware
app.use(helmet());

// CORS configuration
const corsOptions = {
	origin: [
		'http://localhost:5173',
		'http://localhost:3000',
		'http://127.0.0.1:5173',
		'http://localhost:5174',
		'http://localhost:5175',
		'https://interior-admin-dashboard.vercel.app',
		'https://interior-vendor-dashboard-sigma.vercel.app',
		'https://interior-user-frontend.vercel.app'
	],
	credentials: true,
	optionsSuccessStatus: 200,
	methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
	allowedHeaders: [
		'Content-Type',
		'Authorization',
		'X-Requested-With',
		'Accept',
		'Origin',
	],
};
app.use(cors(corsOptions));

// Create uploads directory
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
	fs.mkdirSync(uploadsDir, { recursive: true });
}

// Rate limiting
const limiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 100,
	message: 'Too many requests from this IP, please try again later.',
});

// Middleware
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/', limiter);

// Health check
app.get('/health', (req, res) => {
	res.status(200).json({
		message: 'Server is running!',
		timestamp: new Date().toISOString(),
	});
});

// Test token generation (development only)
app.post('/test/generate-token', async (req, res) => {
	try {
		const { email } = req.body;
		if (!email) {
			return res.status(400).json({ error: 'Email is required' });
		}

		const { admin } = require('./config/firebase');
		const customToken = await admin.auth().createCustomToken(email, {
			email: email,
			email_verified: true,
		});

		res.json({
			customToken,
			email: email,
			message: 'Token generated successfully',
		});
	} catch (error) {
		console.error('Token generation error:', error);
		res.status(500).json({
			error: error.message,
			details: 'Failed to generate Firebase custom token',
		});
	}
});

// ============= API ROUTES =============

// Regular user/vendor routes (Firebase auth)
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/products', productRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/test', testRoutes);
app.use('/api/posts', postRoutes);

// ✅ MERGED: Single admin routes (authentication + management)
app.use('/api/admin', adminRoutes);

// Global error handler
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
	res.status(404).json({
		message: 'Route not found',
		path: req.originalUrl,
	});
});

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
	console.log(`🚀 Server running on port ${PORT}`);
	console.log(`🔐 Admin login: POST http://localhost:${PORT}/api/admin/login`);
	console.log(
		`🔍 Admin validate: GET http://localhost:${PORT}/api/admin/validate`
	);
	console.log(
		`📊 Admin dashboard: GET http://localhost:${PORT}/api/admin/stats`
	);
});

module.exports = app;
