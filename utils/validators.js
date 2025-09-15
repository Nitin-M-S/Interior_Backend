const mongoose = require('mongoose');

class Validators {
	static isValidObjectId(id) {
		return mongoose.Types.ObjectId.isValid(id);
	}

	static isValidEmail(email) {
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		return emailRegex.test(email);
	}

	static isValidPhone(phone) {
		const phoneRegex = /^[6-9]\d{9}$/;
		return phoneRegex.test(phone);
	}

	static isValidPincode(pincode) {
		const pincodeRegex = /^[1-9][0-9]{5}$/;
		return pincodeRegex.test(pincode);
	}

	static isValidUrl(url) {
		try {
			new URL(url);
			return true;
		} catch {
			return false;
		}
	}

	static isValidPrice(price) {
		return !isNaN(price) && price > 0;
	}

	static isValidRating(rating) {
		return !isNaN(rating) && rating >= 1 && rating <= 5;
	}

	static isValidCoordinate(coordinate) {
		return !isNaN(coordinate) && coordinate >= -180 && coordinate <= 180;
	}

	static isValidLatitude(lat) {
		return !isNaN(lat) && lat >= -90 && lat <= 90;
	}

	static isValidLongitude(lng) {
		return !isNaN(lng) && lng >= -180 && lng <= 180;
	}

	static isValidDate(date) {
		return date instanceof Date && !isNaN(date);
	}

	static isValidImageFormat(filename) {
		const allowedFormats = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
		const extension = filename
			.toLowerCase()
			.substring(filename.lastIndexOf('.'));
		return allowedFormats.includes(extension);
	}

	static isValidPassword(password) {
		// At least 8 characters, 1 uppercase, 1 lowercase, 1 number
		const passwordRegex =
			/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
		return passwordRegex.test(password);
	}

	static isValidName(name) {
		// Only letters, spaces, and common punctuation
		const nameRegex = /^[a-zA-Z\s\-\.\']+$/;
		return nameRegex.test(name) && name.length >= 2 && name.length <= 50;
	}

	static isValidCategory(category) {
		const validCategories = [
			'Kitchen',
			'Bedroom',
			'Living Room',
			'Bathroom',
			'Office',
			'Dining Room',
			'Balcony',
			'Pooja Room',
		];
		return validCategories.includes(category);
	}

	static isValidProfessionType(type) {
		const validTypes = [
			'Interior Designer',
			'Architect',
			'Contractor',
			'Furniture Dealer',
			'Decorator',
		];
		return validTypes.includes(type);
	}

	static isValidStyle(style) {
		const validStyles = [
			'Modern',
			'Traditional',
			'Contemporary',
			'Minimalist',
			'Industrial',
			'Scandinavian',
			'Indian',
			'European',
		];
		return validStyles.includes(style);
	}

	static isValidProjectType(type) {
		const validTypes = ['Residential', 'Commercial', 'Industrial'];
		return validTypes.includes(type);
	}

	static isValidBudgetLevel(level) {
		const validLevels = ['Low', 'Medium', 'High'];
		return validLevels.includes(level);
	}

	static isValidStatus(status, allowedStatuses) {
		return allowedStatuses.includes(status);
	}

	static isValidDimensions(dimensions) {
		if (!dimensions || typeof dimensions !== 'object') return false;

		const { length, width, height } = dimensions;
		return (
			!isNaN(length) &&
			length > 0 &&
			!isNaN(width) &&
			width > 0 &&
			!isNaN(height) &&
			height > 0
		);
	}

	static isValidPriceRange(priceRange) {
		if (!priceRange || typeof priceRange !== 'object') return false;

		const { min, max } = priceRange;
		return !isNaN(min) && !isNaN(max) && min >= 0 && max > 0 && min <= max;
	}

	static sanitizeInput(input) {
		if (typeof input !== 'string') return input;

		return input
			.trim()
			.replace(/[<>]/g, '') // Remove potential HTML tags
			.replace(/[\x00-\x1f\x7f-\x9f]/g, ''); // Remove control characters
	}

	static isValidSearchQuery(query) {
		if (!query || typeof query !== 'string') return false;

		const sanitized = this.sanitizeInput(query);
		return sanitized.length >= 2 && sanitized.length <= 100;
	}

	static isValidSortOption(option) {
		const validOptions = [
			'newest',
			'oldest',
			'price_low',
			'price_high',
			'rating',
			'popular',
			'relevance',
		];
		return validOptions.includes(option);
	}

	static isValidPaginationParams(page, limit) {
		const pageNum = parseInt(page);
		const limitNum = parseInt(limit);

		return (
			!isNaN(pageNum) &&
			pageNum > 0 &&
			!isNaN(limitNum) &&
			limitNum > 0 &&
			limitNum <= 100
		);
	}
}

module.exports = Validators;
