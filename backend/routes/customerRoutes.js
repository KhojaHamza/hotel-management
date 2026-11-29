const router = require('express').Router();
const c = require('../controllers/customerController');
const { protect, restrictTo } = require('../middlewares/auth');

router.use(protect);

router.get('/', c.getAll);
router.get('/:id', c.getOne);
router.get('/:id/reservations', c.reservations);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', restrictTo('admin', 'manager'), c.remove);

module.exports = router;