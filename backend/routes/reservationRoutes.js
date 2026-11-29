const router = require('express').Router();
const c = require('../controllers/reservationController');
const s = require('../controllers/stayController');
const { protect } = require('../middlewares/auth');

router.use(protect);

// Routes fixes avant '/:id'
router.get('/current', s.current);
router.get('/arrivals', s.arrivals);
router.get('/departures', s.departures);

router.get('/', c.getAll);
router.get('/:id', c.getOne);
router.post('/', c.create);
router.patch('/:id/cancel', c.cancel);
router.patch('/:id/checkin', s.checkIn);
router.patch('/:id/checkout', s.checkOut);

module.exports = router;