
const admin = require('firebase-admin');
const  dotenv = require("dotenv")
dotenv.config()

const serviceAccount = JSON.parse(process.env.SERVICE_ACCOUNT_KEY)

const initializeFirebase = () => {
	if (!admin.apps.length) {
		try {
			admin.initializeApp({
				credential: admin.credential.cert(serviceAccount),
				databaseURL: process.env.FIREBASE_DATABASE_URL,
				storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
			});
			console.log('✅ Firebase Admin initialized successfully');
		} catch (error) {
			console.error('❌ Firebase Admin initialization failed:', error);
			throw error;
		}
	} else {
		console.log('✅ Firebase Admin already initialized');
	}
};

initializeFirebase();

const verifyFirebaseToken = async (token) => {
	try {
		const decodedToken = await admin.auth().verifyIdToken(token);
		return decodedToken;
	} catch (error) {
		throw new Error('Invalid token');
	}
};

const createCustomToken = async (uid) => {
	try {
		const customToken = await admin.auth().createCustomToken(uid);
		return customToken;
	} catch (error) {
		throw new Error('Error creating custom token');
	}
};

module.exports = {
	admin,
	verifyFirebaseToken,
	createCustomToken,
	initializeFirebase,
};


