import axios from 'axios';

export const handlePayment = async (amount, userInfo, onSuccess) => {
    try {
        const config = {
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${userInfo.token}`,
            },
        };

        const { data: orderData } = await axios.post(
            '/api/payment/create-order',
            { amount },
            config
        );

        const options = {
            key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'YOUR_KEY_ID', // Replace with env var if available or hardcode for dev
            amount: orderData.amount,
            currency: 'INR',
            name: 'Buy-ora',
            description: 'Order Payment',
            order_id: orderData.id,
            handler: function (response) {
                console.log('Payment ID:', response.razorpay_payment_id);
                console.log('Order ID:', response.razorpay_order_id);
                console.log('Signature:', response.razorpay_signature);

                if (onSuccess) {
                    onSuccess(response);
                }
            },
            prefill: {
                name: userInfo.name,
                email: userInfo.email,
                contact: '9999999999', // You might want to get this from user profile if available
            },
            theme: {
                color: '#3399cc',
            },
        };

        const razorpay = new window.Razorpay(options);
        razorpay.open();

        razorpay.on('payment.failed', function (response) {
            alert(response.error.description);
        });

    } catch (error) {
        console.error('Payment Error:', error);
        alert('Something went wrong with payment initialization.');
    }
};
