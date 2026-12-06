import { Module } from '@nestjs/common';
import { IdentityController } from './controller.js';
import { IdentityDatabase } from './database.js';
import { SupabaseSession } from './session.js';
import { SessionSubject } from './session.port.js';
import {
  SESSION_VERIFIER_CONFIG,
  type SessionVerifierConfig,
} from './session.config.js';
import { IdentityService } from './service.js';

@Module({
  controllers: [IdentityController],
  providers: [
    IdentityDatabase,
    // Build the verifier config once from the environment. The adapter receives
    // it injected; it never reads process.env itself.
    {
      provide: SESSION_VERIFIER_CONFIG,
      useFactory: (): SessionVerifierConfig => ({
        issuer: process.env.SUPABASE_URL
          ? new URL('/auth/v1', process.env.SUPABASE_URL).href
          : '',
        audience: 'authenticated',
        algorithms: ['ES256'],
        requiredClaims: ['sub', 'exp'],
      }),
    },
    // Bind the port to the concrete adapter. Change the provider here to swap
    // identity providers (e.g. Auth.js) without touching controllers.
    { provide: SessionSubject, useClass: SupabaseSession },
    IdentityService,
  ],
  exports: [IdentityService, SessionSubject, IdentityDatabase],
})
export class IdentityModule {}
