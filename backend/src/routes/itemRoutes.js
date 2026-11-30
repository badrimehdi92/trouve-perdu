const express = require('express');
const itemController = require('../controllers/itemController');

const router = express.Router();

router.post('/', itemController.createItem);

module.exports = router;
