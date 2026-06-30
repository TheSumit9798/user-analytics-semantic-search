const express = require('express');
const router = express.Router();

const { trackEvent } = require('../controllers/trackController');
const { getAnalytics } = require('../controllers/analyticsController');
const { searchEvents } = require('../controllers/searchController');
const { getSimilarUsers } = require('../controllers/similarUsersController');

router.post('/track', trackEvent);
router.get('/analytics', getAnalytics);
router.get('/search', searchEvents);
router.get('/similar-users', getSimilarUsers);

module.exports = router;
