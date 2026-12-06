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

/** Read `DATABASE_SSL_INSECURE=1` for preview/claim TLS. */
export function databaseSslInsecureFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return env.DATABASE_SSL_INSECURE === "1";
}
