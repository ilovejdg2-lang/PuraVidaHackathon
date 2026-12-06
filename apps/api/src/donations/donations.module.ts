import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { CustodyModule } from '../custody/custody.module.js';
import { DonationsController } from './controller.js';
import { DonationsService } from './service.js';

@Module({
  imports: [IdentityModule, CustodyModule],
  controllers: [DonationsController],
  providers: [DonationsService],
})
export class DonationsModule {}
