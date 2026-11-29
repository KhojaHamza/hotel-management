const router = require('express').Router();
const c = require('../controllers/paymentController');
const { protect } = require('../middlewares/auth');

router.use(protect);

router.get('/invoice/:reservationId', c.invoice);
router.get('/', c.history);
router.post('/', c.pay);

module.exports = router;