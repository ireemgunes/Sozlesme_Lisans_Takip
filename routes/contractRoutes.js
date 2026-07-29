const express = require('express');
const router = express.Router();
const contractController = require('../controllers/contractController');

router.get('/', contractController.getContracts);
router.post('/', contractController.createContract);
router.get('/:id', contractController.getContractDetail);
router.post('/:id/edit', contractController.updateContract);
router.post('/:id/renew', contractController.renewContract);
router.post('/:id/delete', contractController.deleteContract);

module.exports = router;
