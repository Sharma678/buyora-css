import React from 'react';
import { Link } from 'react-router-dom';
import { FaFacebookF, FaInstagram, FaWhatsapp } from 'react-icons/fa';
import './Footer.css';

const Footer = () => {
    return (
        <footer className="footer">
            <div className="footer-container">
                {/* Account Column */}
                <div className="footer-column">
                    <h3 className="footer-title">Account</h3>
                    <Link to="/profile" className="footer-link">My Account</Link>
                    <Link to="/profile?tab=wishlist" className="footer-link">My Wishlist</Link>
                    <Link to="/profile?tab=orders" className="footer-link">Track My Order</Link>
                    <Link to="/cart" className="footer-link">My Cart</Link>
                </div>

                {/* Important Links Column */}
                <div className="footer-column">
                    <h3 className="footer-title">Important Links</h3>
                    <Link to="/page/privacy-policy" className="footer-link">Privacy Policy</Link>
                    <Link to="/page/shipping-policy" className="footer-link">Shipping Policy</Link>
                    <Link to="/page/return-policy" className="footer-link">Return & Refund Policy</Link>
                    <Link to="/page/terms-conditions" className="footer-link">Terms & Conditions</Link>
                </div>

                {/* Quick Links Column */}
                <div className="footer-column">
                    <h3 className="footer-title">Quick Links</h3>
                    <Link to="/" className="footer-link">Home</Link>
                    <Link to="/page/about-us" className="footer-link">About Us</Link>
                    <Link to="/offers" className="footer-link">Offers</Link>
                    <Link to="/page/visit-store" className="footer-link">Visit Store</Link>
                </div>

                {/* Contact Column */}
                <div className="footer-column contact-section">
                    <h4>Get In Touch With Us!</h4>
                    <p className="contact-info">
                        Support: 073582 13318<br />
                        sales@organicblendproducts.com
                    </p>
                    <div className="social-icons">
                        <a href="https://facebook.com" target="_blank" rel="noreferrer" className="social-icon">
                            <FaFacebookF />
                        </a>
                        <a href="https://instagram.com" target="_blank" rel="noreferrer" className="social-icon">
                            <FaInstagram />
                        </a>
                        <a href="https://whatsapp.com" target="_blank" rel="noreferrer" className="social-icon">
                            <FaWhatsapp />
                        </a>
                    </div>
                </div>
            </div>

            <div className="copyright">
                &copy; {new Date().getFullYear()} Buyora. All Rights Reserved.
            </div>
        </footer>
    );
};

export default Footer;
