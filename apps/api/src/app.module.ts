import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthController } from './health.controller.js';
import { CampaignsModule } from './campaigns/campaigns.module.js';
import { DonationsModule } from './donations/donations.module.js';
import { IdentityModule } from './identity/identity.module.js';
import { MaterialsModule } from './materials/materials.module.js';
import { TransparencyModule } from './transparency/transparency.module.js';
import { CustodyModule } from './custody/custody.module.js';
import { EscrowModule } from './escrow/escrow.module.js';
@Module({
  imports: [
    IdentityModule,
    CampaignsModule,
    TransparencyModule,
    DonationsModule,
    CustodyModule,
    MaterialsModule,
    EscrowModule,
  ],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
