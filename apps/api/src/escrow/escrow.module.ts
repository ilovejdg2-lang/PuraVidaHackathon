import { Module } from '@nestjs/common';
import { CustodyModule } from '../custody/custody.module.js';
import { EscrowController } from './controller.js';
import { EscrowService } from './service.js';

@Module({
  imports: [CustodyModule],
  controllers: [EscrowController],
  providers: [EscrowService],
})
export class EscrowModule {}
