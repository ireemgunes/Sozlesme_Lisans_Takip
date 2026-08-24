const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const { authorizeRoles } = require('../middlewares/roleMiddleware');
const { mutationLimiter } = require('../middlewares/rateLimiter');

// Görüntüleme: Tüm oturum açmış kullanıcılar
router.get('/', supplierController.getSuppliers);

// Değişiklik/Mutasyon: Yalnızca Yönetici ve Operatör
router.post('/', authorizeRoles('yonetici', 'operator'), mutationLimiter, supplierController.handleSupplierPost);
router.post('/:id/delete', authorizeRoles('yonetici', 'operator'), mutationLimiter, supplierController.deleteSupplier);

module.exports = router;
