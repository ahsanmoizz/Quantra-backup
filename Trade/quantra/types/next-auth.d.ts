import "next-auth";

declare module "next-auth" {
  interface User {
    id: string;
    isAdmin: boolean;
    adminSecretVerified?: boolean;
    image?: string | null;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      isAdmin: boolean;
      adminSecretVerified?: boolean;
      image?: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    isAdmin: boolean;
    adminSecretVerified?: boolean;
    image?: string | null;
  }
}