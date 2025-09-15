const cloudinary = require('cloudinary').v2;

cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadImage = async (file, folder = 'interior-design') => {
	try {
		let uploadSource;
		if (Buffer.isBuffer(file)) {
			uploadSource = `data:image/jpeg;base64,${file.toString('base64')}`;
		} else if (typeof file === 'string') {
			uploadSource = file;
		} else {
			throw new Error('Invalid file format');
		}

		const result = await cloudinary.uploader.upload(uploadSource, {
			folder,
			resource_type: 'auto',
			transformation: [
				{ width: 1200, height: 800, crop: 'limit' },
				{ quality: 'auto' },
				{ fetch_format: 'auto' },
			],
		});
		console.log('🌥️ Cloudinary upload successful:', {
			public_id: result.public_id,
			secure_url: result.secure_url,
			width: result.width,
			height: result.height,
		});
		return result;
	} catch (error) {
		console.error('❌ Cloudinary upload error:', error);
		throw new Error(`Image upload failed: ${error.message}`);
	}
};

const uploadMultipleImages = async (files, folder = 'interior-design') => {
	try {
		const uploadPromises = files.map((file) => uploadImage(file, folder));
		const results = await Promise.all(uploadPromises);
		return results;
	} catch (error) {
		throw new Error(`Multiple image upload failed: ${error.message}`);
	}
};

const deleteImage = async (publicId) => {
	try {
		const result = await cloudinary.uploader.destroy(publicId);
		return result;
	} catch (error) {
		throw new Error(`Image deletion failed: ${error.message}`);
	}
};

const getImageUrl = (publicId, transformations = {}) => {
	return cloudinary.url(publicId, {
		...transformations,
		secure: true,
	});
};

const optimizeImage = (publicId, options = {}) => {
	const defaultOptions = {
		width: 800,
		height: 600,
		crop: 'fill',
		quality: 'auto',
		fetch_format: 'auto',
	};

	return cloudinary.url(publicId, {
		...defaultOptions,
		...options,
		secure: true,
	});
};

//! Uploading a Video! 
const uploadVideo = async (fileBuffer, folder = 'interior-design/') => {

	try {

		let uploadSource = `data:video/mp4;base64,${fileBuffer.toString('base64')}`;

		const uploadedVideo = await cloudinary.uploader.upload(uploadSource, {
			resource_type: 'video',
			folder,
			transformation: [
				{
					aspect_ratio: "9:16",
					crop: 'fill',
				},
				{ width: 500, height: 600 },
				{ quality: 'auto' },
				{ fetch_format: 'auto' },
			],
			eager_async: true
		});

		console.log('🌥️ Cloudinary Video upload successful:', {
			public_id: uploadedVideo.public_id,
			original_url: uploadedVideo.secure_url,
		});
		return uploadedVideo
	}
	catch (error) {
		console.error('❌ Cloudinary upload error:', error);
		throw new Error(`Video upload failed: ${error.message}`);
	}
};

const uploadMultipleVideos = async (files, folder = 'interior-design/') => {

	try {
		const uploadPromises = files.map((file) => uploadVideo(file, folder));
		const results = await Promise.all(uploadPromises);

		return results;

	} catch (error) {
		throw new Error(`Multiple image upload failed: ${error.message}`);
	}
}

const deleteVideo = async (publicId) => {
	try {
		const result = await cloudinary.uploader.destroy(publicId, {
			resource_type: "video",
		});
		return result;

	}
	catch (error) {
		throw new Error(`Video deletion failed: ${error.message}`);
	}
}

const getVideoUrl = (publicId, transformations = {}) => {
	return cloudinary.url(publicId, {
		resource_type: "video",
		...transformations,
		secure: true,
	});
};

const optimizeVideo = (publicId, options = {}) => {
	const defaultOptions = {
		resource_type: "video",
		width: 900,
		height: 1200,
		crop: 'fill',
		quality: 'auto',
		fetch_format: 'auto',
	};

	return cloudinary.url(publicId, {
		...defaultOptions,
		...options,
		secure: true,
	});
};


module.exports = {
	cloudinary,

	uploadImage,
	uploadMultipleImages,
	deleteImage,
	getImageUrl,
	optimizeImage,

	uploadVideo,
	uploadMultipleVideos,
	deleteVideo,
	getVideoUrl,
	optimizeVideo
};
