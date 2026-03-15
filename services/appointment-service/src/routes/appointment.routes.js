const express = require('express');
const appointmentController = require('../controllers/appointment.controller');

const router = express.Router();
router.post('/', appointmentController.create);
router.get('/', appointmentController.list);
router.delete('/:id', appointmentController.remove);

module.exports = router;
