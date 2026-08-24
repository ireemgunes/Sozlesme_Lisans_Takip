const express = require('express');
const router = express.Router();
const contractController = require('../controllers/contractController');
const { authorizeRoles } = require('../middlewares/roleMiddleware');
const { mutationLimiter } = require('../middlewares/rateLimiter');

// Görüntüleme: Tüm oturum açmış kullanıcılar (yönetici, operatör, görüntüleyen)
router.get('/', contractController.getContracts);
router.get('/:id', contractController.getContractDetail);

// Değişiklik/Mutasyon: Yalnızca Yönetici ve Operatör
router.post('/', authorizeRoles('yonetici', 'operator'), mutationLimiter, contractController.createContract);
router.post('/:id/edit', authorizeRoles('yonetici', 'operator'), mutationLimiter, contractController.updateContract);
router.post('/:id/renew', authorizeRoles('yonetici', 'operator'), mutationLimiter, contractController.renewContract);
router.post('/:id/delete', authorizeRoles('yonetici', 'operator'), mutationLimiter, contractController.deleteContract);

module.exports = router;
