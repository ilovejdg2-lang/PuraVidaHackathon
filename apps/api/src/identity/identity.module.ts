import { Module } from '@nestjs/common';
import { IdentityController } from './controller.js';
import { IdentityDatabase } from './database.js';
import { AuthJsSession } from './session.js';
import { IdentityService } from './service.js';
@Module({
  controllers: [IdentityController],
  providers: [IdentityDatabase, AuthJsSession, IdentityService],
  exports: [IdentityService, AuthJsSession, IdentityDatabase],
})
export class IdentityModule {}
