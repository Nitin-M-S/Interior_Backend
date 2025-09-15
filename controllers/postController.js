const Post = require('../models/Post');
const Vendor = require('../models/Vendor');
const { validationResult } = require('express-validator');
const {
    uploadVideo,
    uploadMultipleVideos,
    deleteVideo,
    getVideoUrl,
    optimizeVideo,
} = require('../config/cloudinary');

const processPostVideo = (post) => {
    if (!post) return post;
    const postObj = post.toObject ? post.toObject() : post;

    if (postObj.video_public_id) {
        postObj.videoURL = getVideoUrl(postObj.video_public_id, {
            width: 800,
            height: 950,
            crop: 'scale',
            quality: 'auto',
            fetch_format: 'auto',
        });
    }

    return postObj;
};

const createPost = async (req, res) => {

    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { caption, vendorId } = req.body;
        if (!vendorId) {
            return res.status(400).json({ success: false, message: 'vendorId is required' });
        }

        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Video file is required' });
        }

        const uploadedVideo = await uploadVideo(req.file.buffer, 'interior-design/vendor-post-videos');

        const postData = {
            vendorId,
            caption: caption || '',
            video_public_id: uploadedVideo.public_id,
            videoURL: uploadedVideo.secure_url,
        };

        const post = new Post(postData);
        await post.save();

        const processedPost = processPostVideo(post);

        res.status(201).json({
            success: true,
            message: 'Post created successfully',
            data: { post: processedPost },
        });
    }
    catch (error) {
        console.error(' Error creating post:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

const getPosts = async (req, res) => {

    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const query = {};

        const posts = await Post.find(query)
            .sort({ created_at: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('vendorId', 'name title location professionType')
            .lean();

        const total = await Post.countDocuments(query);

        const processedPosts = posts.map(processPostVideo);

        res.json({
            success: true,
            data: {
                posts: processedPosts,
                totalPages: Math.ceil(total / limit),
                currentPage: page,
                total,
            },
        });
    } catch (error) {
        console.error('Error fetching posts:', error);
        res.status(500).json(
            {
                success: false,
                message: 'Server error',
                error: error.message
            }
        );
    }
};

const getPostById = async (req, res) => {

    try {
        const post = await Post.findById(req.params.id)
            .populate('vendorId', 'name title location professionType phone email');

        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }

        post.views += 1;
        await post.save()

        const processedPost = processPostVideo(post);

        res.json({
            success: true,
            data: {
                post: processedPost
            }
        });
    } catch (error) {
        console.error('Error fetching post:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

const getVendorPosts = async (req, res) => {

    const { uid } = req.query

    try {
        const vendor = await Vendor.findOne({ firebaseUid: uid });

        if (!vendor) {
            return res.status(404).json({
                success: false,
                message: 'Vendor not found',
            });
        }

        const {
            page = 1,
            limit = 10,
            sort = 'created_at',
            order = 'desc',
        } = req.query;

        const query = { vendorId: vendor._id };

        const sortOrder = order === 'desc' ? -1 : 1;
        const sortObj = {};
        sortObj[sort] = sortOrder;

        const posts = await Post.find(query)
            .sort(sortObj)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .populate('vendorId', 'name title location professionType')
            .lean();

        const total = await Post.countDocuments(query);
        const processedPosts = processPostVideo(posts)

        res.json({
            success: true,
            data: {
                posts: processedPosts,
                totalPages: Math.ceil(total / limit),
                currentPage: parseInt(page),
                total,
            },
        });
    }
     catch (error) {
        console.error('Get vendor posts error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        });
    }
};


const updatePost = async (req, res) => {
    try {
        const { caption } = req.body;

        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

        if (caption !== undefined) post.caption = caption;
        // if (is_active !== undefined) post.is_active = is_active; //!Can be used in future for archieve

        await post.save();

        const processedPost = processPostVideo(post);

        res.json({
            success: true,
            message: 'Post updated successfully',
            data: { post: processedPost },
        })
    }
    catch (error) {
        console.error('Error updating post:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

const deletePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

        if (post.video_public_id) {
            await deleteVideo(post.video_public_id);
        }

        await post.save();

        res.json({ success: true, message: 'Post deleted successfully' });
    }
    catch (error) {
        console.error('Error deleting post:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

const likePost = async (req, res) => {
    try {
        const post = await Post.findByIdAndUpdate(
            req.params.id,
            { $inc: { likes: 1 } },
            { new: true }
        );

        if (!post) return res.status(404).json({
            success: false,
            message: 'Post not found'
        });

        const processedPost = processPostVideo(post);

        res.json({
            success: true,
            data: {
                post: processedPost
            }
        });
    }
    catch (error) {
        console.error('Error liking post:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
};

module.exports = {
    createPost,
    getPosts,
    getPostById,
    getVendorPosts,
    updatePost,
    deletePost,
    likePost,
    processPostVideo,
};

