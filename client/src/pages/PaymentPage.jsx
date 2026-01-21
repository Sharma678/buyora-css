import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const PaymentPage = () => {
    const navigate = useNavigate();
    const [paymentMethod, setPaymentMethod] = useState('COD');

    const submitHandler = (e) => {
        e.preventDefault();
        localStorage.setItem('paymentMethod', paymentMethod);
        navigate('/placeorder');
    };

    return (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="card" style={{ width: '500px' }}>
                <h1>Payment Method</h1>
                <form onSubmit={submitHandler}>
                    <div style={{ marginBottom: '1rem' }}>
                        <div style={{ marginBottom: '0.5rem' }}>
                            <input
                                type="radio"
                                id="COD"
                                name="paymentMethod"
                                value="COD"
                                checked={paymentMethod === 'COD'}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                            />
                            <label htmlFor="COD" style={{ marginLeft: '0.5rem' }}>Cash On Delivery (COD)</label>
                        </div>
                        <div style={{ marginBottom: '0.5rem' }}>
                            <input
                                type="radio"
                                id="Online"
                                name="paymentMethod"
                                value="Online"
                                checked={paymentMethod === 'Online'}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                            />
                            <label htmlFor="Online" style={{ marginLeft: '0.5rem' }}>Online Payment (Credit Card)</label>
                        </div>
                    </div>
                    <button type="submit" className="btn btn-primary">Continue</button>
                </form>
            </div>
        </div>
    );
};

export default PaymentPage;
