const router = require('express').Router();
const c = require('../controllers/dashboardController');
const { protect, restrictTo } = require('../middlewares/auth');

router.get('/', protect, restrictTo('admin', 'manager'), c.stats);

module.exports = router;