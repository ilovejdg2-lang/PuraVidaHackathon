export function postgresConnectionOptions(
  connectionString: string,
  certificateAuthority?: string,
) {
  const ca = certificateAuthority?.trim();
  if (!ca) return { connectionString };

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
  return {
    connectionString: url.toString(),
    ssl: { ca, rejectUnauthorized: true },
  };
}
