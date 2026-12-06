export type PostgresSslOptions = {
  /**
   * When true, accept TLS without verifying the server certificate.
   * Use only for ephemeral Neon claim / local preview hosts that lack a
   * system CA chain. Prefer `certificateAuthority` in real environments.
   */
  insecure?: boolean;
};

export function postgresConnectionOptions(
  connectionString: string,
  certificateAuthority?: string,
  options?: PostgresSslOptions,
) {
  const ca = certificateAuthority?.trim();
  const insecure = options?.insecure === true;

  if (!ca && !insecure) return { connectionString };

  const url = new URL(connectionString);
  // node-postgres replaces the SSL object when the URL defines SSL options.
  for (const option of [
    "ssl",
    "sslmode",
    "sslrootcert",
    "sslcert",
    "sslkey",
    "sslnegotiation",
  ]) {
    url.searchParams.delete(option);
  }

  if (ca) {
    return {
      connectionString: url.toString(),
      ssl: { ca, rejectUnauthorized: !insecure },
    };
  }

  return {
    connectionString: url.toString(),
    ssl: { rejectUnauthorized: false },
  };
}

/**
 * Read `DATABASE_SSL_INSECURE=1` for preview/claim TLS.
 *
 * This flag disables server-certificate verification and is only acceptable for
 * ephemeral preview/claim/login (e.g. Windows hosts without a system CA chain).
 * It is **forbidden in production**: in `NODE_ENV=production` we refuse to honor
 * it and throw, so a misconfigured deployment fails fast instead of silently
 * connecting over unverified TLS.
 */
export function databaseSslInsecureFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const insecure = env.DATABASE_SSL_INSECURE === "1";
  if (insecure && env.NODE_ENV === "production") {
    throw new Error(
      "DATABASE_SSL_INSECURE must not be set when NODE_ENV=production; " +
        "use DATABASE_SSL_CA for verified TLS instead.",
    );
  }
  return insecure;
}
