import {
  Injectable,
  ServiceUnavailableException,
  type OnModuleDestroy,
} from '@nestjs/common';
import {
  databaseSslInsecureFromEnv,
  postgresConnectionOptions,
} from '@humanitarian-platform/shared';
import { Pool, type PoolClient } from 'pg';
@Injectable()
export class IdentityDatabase implements OnModuleDestroy {
  private pool?: Pool;
  async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    if (!process.env.DATABASE_URL)
      throw new ServiceUnavailableException('Falta la conexión de identidad');
    this.pool ??= new Pool({
      ...postgresConnectionOptions(
        process.env.DATABASE_URL,
        process.env.DATABASE_SSL_CA,
        { insecure: databaseSslInsecureFromEnv() },
      ),
      connectionTimeoutMillis: 5000,
    });
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  async onModuleDestroy() {
    await this.pool?.end();
  }
}
