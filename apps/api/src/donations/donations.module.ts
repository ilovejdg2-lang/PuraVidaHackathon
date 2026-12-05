import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { DonationsController } from './controller.js';
import { DonationsService } from './service.js';

@Module({
  imports: [IdentityModule],
  controllers: [DonationsController],
  providers: [DonationsService],
})
export class DonationsModule {}
