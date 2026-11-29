const router = require('express').Router();
const c = require('../controllers/serviceController');
const { protect, restrictTo } = require('../middlewares/auth');

router.use(protect);

// Services consommés (routes fixes avant '/:id')
router.post('/orders', c.order);
router.delete('/orders/:lineId', c.removeOrder);
router.get('/reservation/:reservationId', c.byReservation);

// Catalogue
router.get('/', c.getAll);
router.post('/', restrictTo('admin', 'manager'), c.create);
router.put('/:id', restrictTo('admin', 'manager'), c.update);
router.delete('/:id', restrictTo('admin'), c.remove);

module.exports = router;