const { Router } = require('express');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { idParams } = require('../validators/common');
const schemas = require('../validators/item.schema');
const items = require('../controllers/item.controller');

const router = Router();

router.use(requireAuth);

router.get('/', validate(schemas.listQuery, 'query'), items.listItems);
router.post('/', validate(schemas.createItem), items.createItem);
// Must be registered before '/:id' so "stats" isn't treated as an id.
router.get('/stats', items.getStats);
router.get('/:id', validate(idParams, 'params'), items.getItem);
router.patch('/:id', validate(idParams, 'params'), validate(schemas.updateItem), items.updateItem);
router.patch('/:id/status', validate(idParams, 'params'), validate(schemas.updateStatus), items.updateStatus);
router.delete('/:id', validate(idParams, 'params'), items.deleteItem);

module.exports = router;
