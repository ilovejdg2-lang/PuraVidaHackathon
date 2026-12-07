import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { CampaignsModule } from '../campaigns/campaigns.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { CustodyController } from './controller.js';
import { CustodyService } from './service.js';
import { TrustlessWork } from './trustless-work.js';

@Module({
  imports: [IdentityModule, CampaignsModule, StorageModule],
  controllers: [CustodyController],
  providers: [CustodyService, TrustlessWork],
  exports: [TrustlessWork],
})
export class CustodyModule {}
