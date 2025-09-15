const crypto = require('crypto');
const moment = require('moment');

class Helpers {
	static generateOrderNumber() {
		const timestamp = Date.now().toString();
		const random = Math.random().toString(36).substring(2, 8).toUpperCase();
		return `ORD-${timestamp}-${random}`;
	}

	static generateOTP() {
		return Math.floor(100000 + Math.random() * 900000).toString();
	}

	static hashData(data) {
		return crypto.createHash('sha256').update(data).digest('hex');
	}

	static generateSlug(text) {
		return text
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '');
	}

	static calculateDistance(lat1, lon1, lat2, lon2) {
		const R = 6371; // Earth's radius in kilometers
		const dLat = this.toRad(lat2 - lat1);
		const dLon = this.toRad(lon2 - lon1);
		const a =
			Math.sin(dLat / 2) * Math.sin(dLat / 2) +
			Math.cos(this.toRad(lat1)) *
				Math.cos(this.toRad(lat2)) *
				Math.sin(dLon / 2) *
				Math.sin(dLon / 2);
		const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
		const distance = R * c;
		return distance;
	}

	static toRad(degrees) {
		return degrees * (Math.PI / 180);
	}

	static formatPrice(price, currency = 'INR') {
		const formatter = new Intl.NumberFormat('en-IN', {
			style: 'currency',
			currency: currency,
			minimumFractionDigits: 0,
		});
		return formatter.format(price);
	}

	static formatDate(date, format = 'YYYY-MM-DD') {
		return moment(date).format(format);
	}

	static formatRelativeTime(date) {
		return moment(date).fromNow();
	}

	static sanitizeHtml(html) {
		// Basic HTML sanitization - in production, use a proper library like DOMPurify
		return html
			.replace(/<script[^>]*>.*?<\/script>/gi, '')
			.replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
			.replace(/javascript:/gi, '')
			.replace(/on\w+="[^"]*"/gi, '');
	}

	static validateEmail(email) {
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		return emailRegex.test(email);
	}

	static validatePhone(phone) {
		const phoneRegex = /^[6-9]\d{9}$/; // Indian phone number format
		return phoneRegex.test(phone);
	}

	static validatePincode(pincode) {
		const pincodeRegex = /^[1-9][0-9]{5}$/; // Indian pincode format
		return pincodeRegex.test(pincode);
	}

	static generatePagination(currentPage, totalPages, delta = 2) {
		const pagination = [];
		const startPage = Math.max(1, currentPage - delta);
		const endPage = Math.min(totalPages, currentPage + delta);

		if (startPage > 1) {
			pagination.push(1);
			if (startPage > 2) {
				pagination.push('...');
			}
		}

		for (let i = startPage; i <= endPage; i++) {
			pagination.push(i);
		}

		if (endPage < totalPages) {
			if (endPage < totalPages - 1) {
				pagination.push('...');
			}
			pagination.push(totalPages);
		}

		return pagination;
	}

	static extractColors(imageUrl) {
		// This would typically use an image processing library
		// For now, return dummy colors
		return ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FECA57'];
	}

	static calculateReadingTime(text) {
		const wordsPerMinute = 200;
		const words = text.split(' ').length;
		const minutes = Math.ceil(words / wordsPerMinute);
		return minutes;
	}

	static capitalizeFirstLetter(string) {
		return string.charAt(0).toUpperCase() + string.slice(1);
	}

	static generateRandomColor() {
		const colors = [
			'#FF6B6B',
			'#4ECDC4',
			'#45B7D1',
			'#96CEB4',
			'#FECA57',
			'#FF9FF3',
			'#54A0FF',
			'#5F27CD',
			'#00D2D3',
			'#FF9F43',
			'#4834D4',
			'#686DE0',
			'#30336B',
			'#95A5A6',
			'#F79F1F',
		];
		return colors[Math.floor(Math.random() * colors.length)];
	}

	static debounce(func, wait) {
		let timeout;
		return function executedFunction(...args) {
			const later = () => {
				clearTimeout(timeout);
				func(...args);
			};
			clearTimeout(timeout);
			timeout = setTimeout(later, wait);
		};
	}

	static throttle(func, limit) {
		let inThrottle;
		return function () {
			const args = arguments;
			const context = this;
			if (!inThrottle) {
				func.apply(context, args);
				inThrottle = true;
				setTimeout(() => (inThrottle = false), limit);
			}
		};
	}
}

module.exports = Helpers;
