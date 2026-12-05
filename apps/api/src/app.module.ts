import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { CampaignsModule } from './campaigns/campaigns.module.js';
import { DonationsModule } from './donations/donations.module.js';
import { IdentityModule } from './identity/identity.module.js';
import { TransparencyModule } from './transparency/transparency.module.js';
@Module({
  imports: [IdentityModule, CampaignsModule, TransparencyModule, DonationsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}


