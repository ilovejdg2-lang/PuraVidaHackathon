import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { TransparencyController } from './controller.js';
import { TransparencyService } from './service.js';

@Module({
  imports: [IdentityModule],
  controllers: [TransparencyController],
  providers: [TransparencyService],
  exports: [TransparencyService],
})
export class TransparencyModule {}
