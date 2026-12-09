import { createContext } from 'react';

/**
 * Context instance kept in a stable, component-free module so HMR edits to
 * BookingContext.jsx never create a duplicate context object. See
 * AuthContextInstance.js for the full rationale.
 */
const BookingContext = createContext(null);
export default BookingContext;
