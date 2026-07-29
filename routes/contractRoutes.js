const express = require('express');
const router = express.Router();
const contractController = require('../controllers/contractController');


router.get('/:id', contractController.getContractDetail);
router.get('/', contractController.getContracts);
router.post('/', contractController.createContract);

module.exports = router;
