import { auth } from "./auth-options";

// Compatibility wrapper — v5 beta doesn't export getServerSession
// All existing routes use getServerSession(authOptions) pattern
export { auth as getServerSession };
export { handlers, signIn, signOut } from "./auth-options";
export type { Session } from "next-auth";
