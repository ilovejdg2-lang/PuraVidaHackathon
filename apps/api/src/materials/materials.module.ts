import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { MaterialsController } from './controller.js';
import { MaterialsService } from './service.js';
import { TrackingService } from './tracking.service.js';

@Module({
  imports: [IdentityModule],
  controllers: [MaterialsController],
  providers: [MaterialsService, TrackingService],
  exports: [MaterialsService, TrackingService],
})
export class MaterialsModule {}
