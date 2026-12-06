import { Module } from '@nestjs/common';
import { IdentityController } from './controller.js';
import { IdentityDatabase } from './database.js';
import { AuthJsSession } from './session.js';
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
    //
    // Auth.js custom codec (apps/web/src/auth/jwt.ts) issues a plain HS256 JWT
    // signed with the shared AUTH_SECRET. It carries `sub`/`exp` but no
    // `iss`/`aud` claims, so those are left empty and not asserted; only the
    // allowed algorithms and required claims are used by AuthJsSession.
    {
      provide: SESSION_VERIFIER_CONFIG,
      useFactory: (): SessionVerifierConfig => ({
        issuer: '',
        audience: '',
        algorithms: ['HS256'],
        requiredClaims: ['sub', 'exp'],
      }),
    },
    // Bind the port to the concrete adapter. Change the provider here to swap
    // identity providers without touching controllers.
    { provide: SessionSubject, useClass: AuthJsSession },
    IdentityService,
  ],
  exports: [IdentityService, SessionSubject, IdentityDatabase],
})
export class IdentityModule {}
