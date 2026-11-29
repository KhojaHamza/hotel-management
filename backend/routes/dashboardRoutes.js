const router = require('express').Router();
const c = require('../controllers/dashboardController');
const { protect } = require('../middlewares/auth');

router.get('/', protect, c.stats);

module.exports = router;