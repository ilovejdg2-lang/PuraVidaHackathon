import "next-auth";

declare module "next-auth" {
  interface Session {
    /** Raw signed Auth.js JWT, embedded for authenticated REST API calls. */
    authToken?: string;
    cavosGoogleSubject?: string;
    user: {
      id?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}
