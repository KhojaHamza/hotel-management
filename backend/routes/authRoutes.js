const router = require('express').Router();
const c = require('../controllers/authController');
const { protect, restrictTo } = require('../middlewares/auth');

router.post('/register', protect, restrictTo('admin'), c.register);
router.post('/login', c.login);
router.get('/me', protect, c.me);
module.exports = router;