const express = require('express');
const multer = require('multer');
const {
    createPost,
    getPosts,
    getPostById,
    getVendorPosts,
    updatePost,
    deletePost,
    likePost,
} = require('../controllers/postController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validation');
const storage = multer.memoryStorage();
const router = express.Router();

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 100 * 1024 * 1024,
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('video/')) {
            cb(null, true);
        } else {
            cb(new Error('Only video files are allowed'), false);
        }
    },
});

router.get('/', getPosts);

router.get('/vendors', authenticate, authorize('vendor'), getVendorPosts)
router.get('/:id', getPostById);

router.post(
    '/',
    authenticate,
    authorize('vendor'),
    upload.single('video'),
    handleValidationErrors,
    createPost
);

router.put(
    '/:id',
    authenticate,
    authorize('vendor'),
    handleValidationErrors,
    updatePost
);

router.patch('/:id/like', authenticate, likePost);

router.delete('/:id', authenticate, authorize('vendor'), deletePost);

module.exports = router;