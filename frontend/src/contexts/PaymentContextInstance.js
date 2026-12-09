import { createContext } from 'react';

/**
 * Context instance kept in a stable, component-free module so HMR edits to
 * PaymentContext.jsx never create a duplicate context object. See
 * AuthContextInstance.js for the full rationale.
 */
const PaymentContext = createContext(null);
export default PaymentContext;
