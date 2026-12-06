import { BadRequestException, Body, Controller, Inject, Post } from '@nestjs/common';
import { z } from 'zod';
import { EscrowService } from './service.js';

const signedBody = z.strictObject({
  signedXdr: z.string().min(100).max(19000).regex(/^[A-Za-z0-9+/=]+$/),
});

const deployBody = z.strictObject({
  campaignId: z.string(),
  title: z.string(),
  description: z.string(),
  amount: z.string(),
  signer: z.string(),
  admin: z.string(),
  approver: z.string(),
  releaseSigner: z.string(),
  disputeResolver: z.string(),
  platform: z.string(),
});

const fundBody = z.strictObject({
  contractId: z.string(),
  signer: z.string(),
  amount: z.string(),
});

@Controller('v1/escrow')
export class EscrowController {
  constructor(@Inject(EscrowService) private readonly escrow: EscrowService) {}

  @Post('deploy')
  deploy(@Body() body: unknown) {
    const input = deployBody.safeParse(body);
    if (!input.success) throw new BadRequestException('Solicitud de escrow inválida');
    return this.escrow.deploy(input.data);
  }

  @Post('fund')
  fund(@Body() body: unknown) {
    const input = fundBody.safeParse(body);
    if (!input.success) throw new BadRequestException('Solicitud de aporte inválida');
    return this.escrow.fund(input.data);
  }

  @Post('send-transaction')
  sendTransaction(@Body() body: unknown) {
    const parsed = signedBody.safeParse(body);
    if (!parsed.success) throw new BadRequestException('El XDR firmado es inválido');
    return this.escrow.sendTransaction(parsed.data.signedXdr);
  }
}
