const express = require('express');
const itemController = require('../controllers/itemController');

const router = express.Router();

router.get('/', itemController.getItems);
router.post('/', itemController.createItem);
router.patch('/:id', itemController.updateItem);
router.patch('/:id/return', itemController.returnItem);
router.delete('/:id', itemController.deleteItem);

module.exports = router;
