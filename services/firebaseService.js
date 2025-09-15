const admin = require('firebase-admin');
const { admin: firebaseAdmin } = require('../config/firebase');

class FirebaseService {
	static async createUser(userData) {
		try {
			const userRecord = await firebaseAdmin.auth().createUser({
				email: userData.email,
				password: userData.password,
				displayName: userData.name,
				phoneNumber: userData.phone,
			});
			return userRecord;
		} catch (error) {
			throw new Error(`Failed to create user: ${error.message}`);
		}
	}

	static async updateUser(uid, userData) {
		try {
			const userRecord = await firebaseAdmin.auth().updateUser(uid, userData);
			return userRecord;
		} catch (error) {
			throw new Error(`Failed to update user: ${error.message}`);
		}
	}

	static async deleteUser(uid) {
		try {
			await firebaseAdmin.auth().deleteUser(uid);
			return { success: true };
		} catch (error) {
			throw new Error(`Failed to delete user: ${error.message}`);
		}
	}

	static async getUserByEmail(email) {
		try {
			const userRecord = await firebaseAdmin.auth().getUserByEmail(email);
			return userRecord;
		} catch (error) {
			throw new Error(`Failed to get user: ${error.message}`);
		}
	}

	static async setCustomClaims(uid, claims) {
		try {
			await firebaseAdmin.auth().setCustomUserClaims(uid, claims);
			return { success: true };
		} catch (error) {
			throw new Error(`Failed to set custom claims: ${error.message}`);
		}
	}

	static async sendPasswordResetEmail(email) {
		try {
			const link = await firebaseAdmin.auth().generatePasswordResetLink(email);
			return { resetLink: link };
		} catch (error) {
			throw new Error(`Failed to generate reset link: ${error.message}`);
		}
	}

	static async verifyIdToken(token) {
		try {
			const decodedToken = await firebaseAdmin.auth().verifyIdToken(token);
			return decodedToken;
		} catch (error) {
			throw new Error(`Failed to verify token: ${error.message}`);
		}
	}
}

module.exports = FirebaseService;
