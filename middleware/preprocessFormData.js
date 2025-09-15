const Vendor = require('../models/Vendor');

const preprocessProductFormData = async (req, res, next) => {
  try {
    console.log('🔍 PREPROCESSING: Raw form data:', req.body);

    // ✅ Handle priceRange
    if (req.body.priceRange) {
      req.body.priceRange = {
        min: req.body.priceRange.min ? Number(req.body.priceRange.min) : 0,
        max: req.body.priceRange.max ? Number(req.body.priceRange.max) : 0,
        currency: req.body.priceRange.currency || 'INR',
      };
    } else if (req.body['priceRange.min'] || req.body['priceRange.max']) {
      req.body.priceRange = {
        min: Number(req.body['priceRange.min']) || 0,
        max: Number(req.body['priceRange.max']) || 0,
        currency: req.body['priceRange.currency'] || 'INR',
      };
      delete req.body['priceRange.min'];
      delete req.body['priceRange.max'];
      delete req.body['priceRange.currency'];
    }

    // ✅ Normalize array fields
    const arrayFields = [
      'features',
      'tags',
      'exclusions',
      'materialsUsed',
      'availableColors',
      'productFeatures',
    ];

    arrayFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (Array.isArray(req.body[field])) {
          req.body[field] = req.body[field].map((val) =>
            typeof val === 'string' ? val.trim() : val
          );
        } else if (typeof req.body[field] === 'string') {
          req.body[field] = [req.body[field].trim()];
        } else {
          req.body[field] = [];
        }
      }
    });

    // ✅ Boolean conversion
    if (req.body.customizablePackages !== undefined) {
      req.body.customizablePackages =
        req.body.customizablePackages === 'true' ||
        req.body.customizablePackages === true;
    }

    // ✅ Numeric conversion
    if (req.body.consultationFee !== undefined) {
      req.body.consultationFee = Number(req.body.consultationFee) || 0;
    }

    // ✅ Attach vendor info
    const vendor = await Vendor.findOne({ firebaseUid: req.user.uid });
    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found',
        errors: ['Vendor not found'],
      });
    }
    req.body.vendorId = vendor._id.toString();
    req.body.vendorName = vendor.name;

    console.log('✅ PREPROCESSING: Processed form data:', req.body);
    next();
  } catch (error) {
    console.error('❌ PREPROCESSING: Error:', error);
    res.status(500).json({
      success: false,
      message: 'Form data preprocessing failed',
      error: error.message,
    });
  }
};

module.exports = {
  preprocessProductFormData,
};
