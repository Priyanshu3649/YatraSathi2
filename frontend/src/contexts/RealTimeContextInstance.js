import { createContext } from 'react';

/**
 * Context instance kept in a stable, component-free module so HMR edits to
 * RealTimeContext.jsx never create a duplicate context object. See
 * AuthContextInstance.js for the full rationale.
 */
const RealTimeContext = createContext(null);
export default RealTimeContext;
