import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { CustodyModule } from '../custody/custody.module.js';
import { DonationsController } from './controller.js';
import { DonationsService } from './service.js';
import { DonationsRepository } from './repository.js';
import { PostgresDonationsRepository } from './postgres.repository.js';

@Module({
  imports: [IdentityModule, CustodyModule],
  controllers: [DonationsController],
  providers: [
    DonationsService,
    { provide: DonationsRepository, useClass: PostgresDonationsRepository },
  ],
})
export class DonationsModule {}
