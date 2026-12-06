import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { MaterialsModule } from '../materials/materials.module.js';
import { CampaignsController } from './controller.js';
import { CampaignsService } from './service.js';

@Module({
  imports: [IdentityModule, MaterialsModule],
  controllers: [CampaignsController],
  providers: [CampaignsService],
  exports: [CampaignsService],
})
export class CampaignsModule {}
