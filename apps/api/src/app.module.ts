import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { CampaignsModule } from './campaigns/campaigns.module.js';
import { IdentityModule } from './identity/identity.module.js';
import { TransparencyModule } from './transparency/transparency.module.js';
@Module({
  imports: [IdentityModule, CampaignsModule, TransparencyModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}


