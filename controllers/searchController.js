const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const User = require('../models/User');

const globalSearch = async (req, res) => {
  try {
    const { query, type = 'all', page = 1, limit = 10 } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const searchRegex = new RegExp(query, 'i');
    const results = {};

    // Search products
    if (type === 'all' || type === 'products') {
      const productQuery = {
        status: 'active',
        $or: [
          { name: searchRegex },
          { shortDescription: searchRegex },
          { fullDescription: searchRegex },
          { vendorName: searchRegex },
          { tags: { $in: [searchRegex] } },
          { category: searchRegex },
        ],
      };

      const products = await Product.find(productQuery)
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .populate('vendorId', 'name title rating location')
        .sort({ rating: -1, views: -1 });

      const productsTotal = await Product.countDocuments(productQuery);

      results.products = {
        data: products,
        total: productsTotal,
        totalPages: Math.ceil(productsTotal / limit),
        currentPage: parseInt(page),
      };
    }

    // Search vendors
    if (type === 'all' || type === 'vendors') {
      const vendorQuery = {
        status: 'active',
        $or: [
          { name: searchRegex },
          { title: searchRegex },
          { about: searchRegex },
          { professionType: searchRegex },
          { categories: { $in: [searchRegex] } },
          { 'location.city': searchRegex },
          { 'location.state': searchRegex },
          { businessHighlights: { $in: [searchRegex] } },
        ],
      };

      const vendors = await Vendor.find(vendorQuery)
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .sort({ rating: -1, reviewCount: -1 });

      const vendorsTotal = await Vendor.countDocuments(vendorQuery);

      results.vendors = {
        data: vendors,
        total: vendorsTotal,
        totalPages: Math.ceil(vendorsTotal / limit),
        currentPage: parseInt(page),
      };
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const searchSuggestions = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query || query.length < 2) {
      return res.json({ suggestions: [] });
    }

    const searchRegex = new RegExp(query, 'i');
    const suggestions = [];

    // Get product suggestions
    const products = await Product.find({
      status: 'active',
      name: searchRegex,
    })
      .limit(5)
      .select('name category');

    products.forEach(product => {
      suggestions.push({
        text: product.name,
        type: 'product',
        category: product.category,
      });
    });

    // Get vendor suggestions
    const vendors = await Vendor.find({
      status: 'active',
      $or: [
        { name: searchRegex },
        { title: searchRegex },
      ],
    })
      .limit(5)
      .select('name title professionType');

    vendors.forEach(vendor => {
      suggestions.push({
        text: vendor.name,
        type: 'vendor',
        subtitle: vendor.professionType,
      });
    });

    // Get category suggestions
    const categories = await Product.distinct('category');
    const categoryMatches = categories.filter(cat => 
      cat.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 3);

    categoryMatches.forEach(category => {
      suggestions.push({
        text: category,
        type: 'category',
      });
    });

    res.json({ suggestions: suggestions.slice(0, 10) });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const advancedSearch = async (req, res) => {
  try {
    const {
      query,
      category,
      priceMin,
      priceMax,
      rating,
      city,
      state,
      professionType,
      budgetLevel,
      sortBy = 'relevance',
      page = 1,
      limit = 12,
    } = req.query;

    // Build search query
    const searchQuery = { status: 'active' };

    if (query) {
      const searchRegex = new RegExp(query, 'i');
      searchQuery.$or = [
        { name: searchRegex },
        { shortDescription: searchRegex },
        { fullDescription: searchRegex },
        { tags: { $in: [searchRegex] } },
      ];
    }

    if (category) searchQuery.category = category;
    if (priceMin || priceMax) {
      searchQuery['priceRange.min'] = {};
      if (priceMin) searchQuery['priceRange.min'].$gte = parseFloat(priceMin);
      if (priceMax) searchQuery['priceRange.max'] = { $lte: parseFloat(priceMax) };
    }
    if (rating) searchQuery.rating = { $gte: parseFloat(rating) };
    if (city) searchQuery['location.cities'] = { $in: [city] };
    if (state) searchQuery['location.serviceableAreas'] = { $in: [state] };

    // Sort options
    let sortOptions = {};
    switch (sortBy) {
      case 'price_low':
        sortOptions = { 'priceRange.min': 1 };
        break;
      case 'price_high':
        sortOptions = { 'priceRange.max': -1 };
        break;
      case 'rating':
        sortOptions = { rating: -1, reviewCount: -1 };
        break;
      case 'newest':
        sortOptions = { createdAt: -1 };
        break;
      case 'popular':
        sortOptions = { views: -1, rating: -1 };
        break;
      default:
        sortOptions = { rating: -1, views: -1 };
    }

    const products = await Product.find(searchQuery)
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('vendorId', 'name title rating location professionType budgetLevel');

    const total = await Product.countDocuments(searchQuery);

    // Get facets for filtering
    const facets = await Product.aggregate([
      { $match: searchQuery },
      {
        $facet: {
          categories: [
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ],
          priceRanges: [
            {
              $group: {
                _id: null,
                minPrice: { $min: '$priceRange.min' },
                maxPrice: { $max: '$priceRange.max' },
              },
            },
          ],
          ratings: [
            { $group: { _id: { $floor: '$rating' }, count: { $sum: 1 } } },
            { $sort: { _id: -1 } },
          ],
        },
      },
    ]);

    res.json({
      products,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total,
      facets: facets[0],
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const searchByLocation = async (req, res) => {
  try {
    const { lat, lng, radius = 50, type = 'vendors' } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }

    const radiusInRadians = radius / 6371; // Earth's radius in kilometers

    if (type === 'vendors') {
      const vendors = await Vendor.find({
        status: 'active',
        'location.geo': {
          $geoWithin: {
            $centerSphere: [[parseFloat(lng), parseFloat(lat)], radiusInRadians],
          },
        },
      })
        .sort({ rating: -1 })
        .limit(20);

      res.json({ vendors });
    } else {
      const products = await Product.find({
        status: 'active',
        'location.geo': {
          $geoWithin: {
            $centerSphere: [[parseFloat(lng), parseFloat(lat)], radiusInRadians],
          },
        },
      })
        .populate('vendorId', 'name title rating location')
        .sort({ rating: -1 })
        .limit(20);

      res.json({ products });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getSearchAnalytics = async (req, res) => {
  try {
    // This would be for admin use
    const analytics = {
      topSearchTerms: [
        { term: 'modern kitchen', count: 1245 },
        { term: 'living room design', count: 987 },
        { term: 'bedroom interior', count: 756 },
      ],
      popularCategories: [
        { category: 'Kitchen', searches: 2134 },
        { category: 'Living Room', searches: 1876 },
        { category: 'Bedroom', searches: 1543 },
      ],
      searchTrends: {
        daily: [
          { date: '2025-07-01', searches: 345 },
          { date: '2025-07-02', searches: 412 },
          { date: '2025-07-03', searches: 389 },
        ],
      },
    };

    res.json(analytics);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  globalSearch,
  searchSuggestions,
  advancedSearch,
  searchByLocation,
  getSearchAnalytics,
};
