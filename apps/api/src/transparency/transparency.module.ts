import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { MaterialsModule } from '../materials/materials.module.js';
import { TransparencyController } from './controller.js';
import { TransparencyService } from './service.js';

@Module({
  imports: [IdentityModule, MaterialsModule],
  controllers: [TransparencyController],
  providers: [TransparencyService],
  exports: [TransparencyService],
})
export class TransparencyModule {}
