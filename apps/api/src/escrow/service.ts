import {
  BadRequestException,
  ConflictException,
  Injectable,
  Inject,
} from '@nestjs/common';
import {
  deployPayload,
  fundPayload,
  type DeployInput,
  type FundInput,
} from '@humanitarian-platform/shared';
import { TrustlessWork } from '../custody/trustless-work.js';

@Injectable()
export class EscrowService {
  constructor(@Inject(TrustlessWork) private readonly tw: TrustlessWork) {}

  async deploy(input: DeployInput) {
    let payload: ReturnType<typeof deployPayload>;
    try {
      payload = deployPayload(input);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Solicitud de escrow inválida',
      );
    }
    if (await this.tw.existsCampaign(payload.engagementId, payload.roles.platform)) {
      throw new ConflictException('Ya existe un escrow para esta campaña');
    }
    return this.tw.buildDeploy(payload);
  }

  async fund(input: FundInput) {
    let payload: ReturnType<typeof fundPayload>;
    try {
      payload = fundPayload(input);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Solicitud de aporte inválida',
      );
    }
    return this.tw.prepareFund(payload);
  }

  sendTransaction(signedXdr: string) {
    return this.tw.submit(signedXdr);
  }
}
