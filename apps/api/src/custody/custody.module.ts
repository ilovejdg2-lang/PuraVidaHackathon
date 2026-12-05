import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { CustodyController } from './controller.js';
import { CustodyService } from './service.js';
import { TrustlessWork } from './trustless-work.js';

@Module({
  imports: [IdentityModule],
  controllers: [CustodyController],
  providers: [CustodyService, TrustlessWork],
})
export class CustodyModule {}
