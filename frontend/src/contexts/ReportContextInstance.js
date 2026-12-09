import { createContext } from 'react';

/**
 * Context instance kept in a stable, component-free module so HMR edits to
 * ReportContext.jsx never create a duplicate context object. See
 * AuthContextInstance.js for the full rationale.
 */
const ReportContext = createContext(null);
export default ReportContext;
