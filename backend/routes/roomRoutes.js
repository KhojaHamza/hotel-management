const router = require('express').Router();
const c = require('../controllers/roomController');
const { protect, restrictTo } = require('../middlewares/auth');

router.use(protect);

router.get('/available', c.available);          // avant '/:id'
router.get('/', c.getAll);
router.get('/:id', c.getOne);
router.patch('/:id/status', c.updateStatus);    // tous les rôles (ex. réceptionniste : cleaning)
router.post('/', restrictTo('admin', 'manager'), c.create);
router.put('/:id', restrictTo('admin', 'manager'), c.update);
router.delete('/:id', restrictTo('admin'), c.remove);

module.exports = router;