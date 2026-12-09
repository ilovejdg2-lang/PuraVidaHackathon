import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { CampaignsModule } from '../campaigns/campaigns.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { CustodyController } from './controller.js';
import { PLATFORM_FEE_CONFIG, loadPlatformFeeConfig } from './platform-fee.config.js';
import { CustodyService } from './service.js';
import { TrustlessWork } from './trustless-work.js';
import { AutoReleaseService } from './auto-release.service.js';

@Module({
  imports: [IdentityModule, CampaignsModule, StorageModule],
  controllers: [CustodyController],
  providers: [
    // Build the platform fee once from the environment. The service receives it
    // injected; it never reads process.env itself. Defaults to 0 bps.
    {
      provide: PLATFORM_FEE_CONFIG,
      useFactory: () => loadPlatformFeeConfig(),
    },
    CustodyService,
    AutoReleaseService,
    TrustlessWork,
  ],
  exports: [TrustlessWork, AutoReleaseService],
})
export class CustodyModule {}
