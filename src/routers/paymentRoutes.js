// paymentRoutes.js
const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const authMiddleware = require('../middlewares/userAuthMiddleware');

// Stripe checkout success (verifies session_id)
router.get('/stripe/success/:paymentOrderId', authMiddleware, paymentController.stripeSuccessHandler);

// Define route for payment success (Razorpay)
router.get('/:paymentId',authMiddleware, paymentController.paymentSuccessHandler);

module.exports = router;
