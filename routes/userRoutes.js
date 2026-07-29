const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { isAdmin } = require('../middlewares/authMiddleware');

router.get('/', isAdmin, userController.getUsersPage);
router.post('/telegram-guncelle/:id', isAdmin, userController.updateTelegramId);
router.post('/ekle', isAdmin, userController.createUser);
router.post('/genel-guncelle/:id', isAdmin, userController.updateUserInfo);
router.post('/sil/:id', isAdmin, userController.deleteUser);

module.exports = router;
