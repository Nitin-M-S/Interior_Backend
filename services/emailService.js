const nodemailer = require('nodemailer');

class EmailService {
	constructor() {
		this.transporter = nodemailer.createTransport({
			host: process.env.SMTP_HOST,
			port: process.env.SMTP_PORT,
			secure: process.env.NODE_ENV === 'production',
			auth: {
				user: process.env.SMTP_USER,
				pass: process.env.SMTP_PASS,
			},
		});
	}

	async sendWelcomeEmail(userEmail, userName) {
		try {
			const mailOptions = {
				from: process.env.SMTP_USER,
				to: userEmail,
				subject: 'Welcome to Interior Design Platform',
				html: `
          <h2>Welcome to Interior Design Platform, ${userName}!</h2>
          <p>Thank you for joining our community of interior design enthusiasts.</p>
          <p>You can now:</p>
          <ul>
            <li>Browse thousands of design ideas</li>
            <li>Connect with professional designers</li>
            <li>Save your favorite designs</li>
            <li>Get personalized recommendations</li>
          </ul>
          <p>Happy designing!</p>
        `,
			};

			await this.transporter.sendMail(mailOptions);
			return { success: true };
		} catch (error) {
			throw new Error(`Failed to send welcome email: ${error.message}`);
		}
	}

	async sendVendorApprovalEmail(vendorEmail, vendorName) {
		try {
			const mailOptions = {
				from: process.env.SMTP_USER,
				to: vendorEmail,
				subject: 'Your Vendor Account Has Been Approved',
				html: `
          <h2>Congratulations ${vendorName}!</h2>
          <p>Your vendor account has been approved and is now active.</p>
          <p>You can now:</p>
          <ul>
            <li>Create and manage your product listings</li>
            <li>Receive customer inquiries</li>
            <li>Build your professional profile</li>
            <li>Access analytics and insights</li>
          </ul>
          <p>Start showcasing your work today!</p>
        `,
			};

			await this.transporter.sendMail(mailOptions);
			return { success: true };
		} catch (error) {
			throw new Error(`Failed to send approval email: ${error.message}`);
		}
	}

	async sendNewMessageNotification(vendorEmail, customerName, message) {
		try {
			const mailOptions = {
				from: process.env.SMTP_USER,
				to: vendorEmail,
				subject: 'New Customer Inquiry',
				html: `
          <h2>New Message from ${customerName}</h2>
          <p><strong>Message:</strong></p>
          <p>${message}</p>
          <p>Log in to your dashboard to respond.</p>
        `,
			};

			await this.transporter.sendMail(mailOptions);
			return { success: true };
		} catch (error) {
			throw new Error(`Failed to send message notification: ${error.message}`);
		}
	}

	async sendOrderConfirmation(customerEmail, orderDetails) {
		try {
			const mailOptions = {
				from: process.env.SMTP_USER,
				to: customerEmail,
				subject: `Order Confirmation - ${orderDetails.orderNumber}`,
				html: `
          <h2>Order Confirmation</h2>
          <p>Thank you for your order!</p>
          <p><strong>Order Number:</strong> ${orderDetails.orderNumber}</p>
          <p><strong>Service:</strong> ${orderDetails.serviceName}</p>
          <p><strong>Vendor:</strong> ${orderDetails.vendorName}</p>
          <p><strong>Total Amount:</strong> ₹${orderDetails.totalAmount}</p>
          <p>We'll keep you updated on the progress of your order.</p>
        `,
			};

			await this.transporter.sendMail(mailOptions);
			return { success: true };
		} catch (error) {
			throw new Error(`Failed to send order confirmation: ${error.message}`);
		}
	}

	async sendPasswordReset(userEmail, resetLink) {
		try {
			const mailOptions = {
				from: process.env.SMTP_USER,
				to: userEmail,
				subject: 'Password Reset Request',
				html: `
          <h2>Password Reset Request</h2>
          <p>You requested to reset your password. Click the link below to reset it:</p>
          <p><a href="${resetLink}">Reset Password</a></p>
          <p>If you didn't request this, please ignore this email.</p>
          <p>This link will expire in 1 hour.</p>
        `,
			};

			await this.transporter.sendMail(mailOptions);
			return { success: true };
		} catch (error) {
			throw new Error(`Failed to send password reset email: ${error.message}`);
		}
	}

	async sendReviewNotification(vendorEmail, reviewDetails) {
		try {
			const mailOptions = {
				from: process.env.SMTP_USER,
				to: vendorEmail,
				subject: 'New Review Received',
				html: `
          <h2>New Review for Your Service</h2>
          <p><strong>Rating:</strong> ${reviewDetails.rating}/5 stars</p>
          <p><strong>Review:</strong></p>
          <p>${reviewDetails.reviewText}</p>
          <p><strong>Reviewer:</strong> ${reviewDetails.reviewerName}</p>
          <p>Log in to your dashboard to view and respond.</p>
        `,
			};

			await this.transporter.sendMail(mailOptions);
			return { success: true };
		} catch (error) {
			throw new Error(`Failed to send review notification: ${error.message}`);
		}
	}
}

module.exports = new EmailService();
