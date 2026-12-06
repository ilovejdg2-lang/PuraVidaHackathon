import { Module } from '@nestjs/common';
import { IdentityController } from './controller.js';
import { IdentityDatabase } from './database.js';
import { SupabaseSession } from './session.js';
import { SessionSubject } from './session.port.js';
import { IdentityService } from './service.js';
@Module({
  controllers: [IdentityController],
  providers: [IdentityDatabase, { provide: SessionSubject, useClass: SupabaseSession }, IdentityService],
  exports: [IdentityService, SessionSubject, IdentityDatabase],
})
export class IdentityModule {}
