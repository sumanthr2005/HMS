const express = require('express');
const doctorController = require('../controllers/doctor.controller');

const router = express.Router();
router.post('/', doctorController.create);
router.get('/', doctorController.list);
router.get('/:id', doctorController.getById);
router.put('/:id', doctorController.update);
router.delete('/:id', doctorController.remove);

module.exports = router;
