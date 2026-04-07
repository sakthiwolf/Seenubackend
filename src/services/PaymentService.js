// Import necessary modules
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const Order = require('../models/Order');
const PaymentStatus = require('../domain/PaymentStatus');
const PaymentOrderStatus = require('../domain/PaymentOrderStatus');
const OrderStatus = require('../domain/OrderStatus');

class PaymentService {

    async createOrder(user, orders) {
        const amount = orders.reduce((sum, order) => sum + order.totalSellingPrice, 0);

        const paymentOrder = new PaymentOrder({
            amount,
            user: user._id,
            orders: orders.map(order => order._id)
        });

        return await paymentOrder.save();
    }

    async getPaymentOrderById(orderId) {
        const paymentOrder = await PaymentOrder.findById(orderId);
        if (!paymentOrder) {
            throw new Error('Payment order not found');
        }
        return paymentOrder;
    }

    async getPaymentOrderByPaymentId(paymentId) {
        const paymentOrder = await PaymentOrder.findOne({ paymentLinkId: paymentId });
        if (!paymentOrder) {
            throw new Error('Payment order not found');
        }
        return paymentOrder;
    }

    async proceedPaymentOrder(paymentOrder) {
        if (paymentOrder.status === PaymentOrderStatus.PENDING) {

            // Update all orders as paid
            await Promise.all(paymentOrder.orders.map(async (orderId) => {
                const order = await Order.findById(orderId);
                order.paymentStatus = PaymentStatus.COMPLETED;
                order.orderStatus = OrderStatus.PLACED;
                await order.save();
            }));

            paymentOrder.status = PaymentOrderStatus.SUCCESS;
            await paymentOrder.save();

            return true;
        }
        return false;
    }

    async createStripePaymentLink(user, amount, orderId) {
        try {
            const session = await stripe.checkout.sessions.create({
                payment_method_types: ['card'],
                mode: 'payment',
                success_url: `http://localhost:5173/payment-success/${orderId}?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: 'http://localhost:5173/payment-cancel',
                line_items: [{
                    price_data: {
                        currency: 'usd',
                        unit_amount: amount * 100,
                        product_data: {
                            name: 'EndlessCart payment'
                        }
                    },
                    quantity: 1
                }]
            });

            return session.url;

        } catch (err) {
            throw new Error(err.message);
        }
    }

    async verifyStripeSessionPaid(sessionId) {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        return session && session.payment_status === 'paid';
    }
}

module.exports = new PaymentService();