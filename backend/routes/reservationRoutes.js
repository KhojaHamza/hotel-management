const router = require('express').Router();
const c = require('../controllers/reservationController');
const { protect } = require('../middlewares/auth');

router.use(protect);

router.get('/', c.getAll);
router.get('/:id', c.getOne);
router.post('/', c.create);
router.patch('/:id/cancel', c.cancel);

module.exports = router;