import { Module } from '@nestjs/common';
import { IdentityController } from './controller.js';
import { IdentityDatabase } from './database.js';
import { SupabaseSession } from './session.js';
import { IdentityService } from './service.js';
@Module({
  controllers: [IdentityController],
  providers: [IdentityDatabase, SupabaseSession, IdentityService],
  exports: [IdentityService, SupabaseSession, IdentityDatabase],
})
export class IdentityModule {}
