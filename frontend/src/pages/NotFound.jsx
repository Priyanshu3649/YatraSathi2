import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <main style={{ padding: '40px 20px', textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
    <h1>404 - Page Not Found</h1>
    <p style={{ color: '#4b5563', margin: '12px 0 24px' }}>
      The page you are looking for does not exist or has been moved.
    </p>
    <Link to="/" className="erp-btn erp-btn-primary" style={{ textDecoration: 'none', padding: '8px 16px' }}>
      Return to Home
    </Link>
  </main>
);

export default NotFound;
