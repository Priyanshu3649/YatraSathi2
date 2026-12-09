import { createContext } from 'react';

/**
 * The React context instance lives in this dedicated module (no components
 * exported here) so that HMR edits to AuthContext.jsx never create a
 * second context object. A duplicate instance makes useContext() return
 * undefined inside components from the other module graph, producing
 * "useAuth must be used within an AuthProvider" even though the provider
 * is mounted. Keeping the instance in a stable, non-component module
 * guarantees one identity across hot reloads.
 */
const AuthContext = createContext(null);

export default AuthContext;
