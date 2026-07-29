const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');

router.get('/', supplierController.getSuppliers);
router.post('/', supplierController.handleSupplierPost);
router.post('/:id/delete', supplierController.deleteSupplier);

module.exports = router;
