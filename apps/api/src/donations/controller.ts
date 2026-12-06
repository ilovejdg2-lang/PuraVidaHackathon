import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Inject,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { SessionSubject } from '../identity/session.port.js';
import { DonationsService } from './service.js';

function validate<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    throw new BadRequestException('Solicitud de donativo inválida');
  return parsed.data;
}

@Controller('v1')
export class DonationsController {
  constructor(
    @Inject(SessionSubject) private readonly sessions: SessionSubject,
    @Inject(DonationsService) private readonly donations: DonationsService,
  ) {}

  @Header('Cache-Control', 'private, no-store')
  @Get('me/wallets/:walletId/balance')
  async balance(
    @Headers('authorization') header: string,
    @Param('walletId') walletId: string,
  ) {
    return this.donations.balance(
      await this.sessions.subject(header),
      validate(z.uuid(), walletId),
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('me/donations')
  async history(
    @Headers('authorization') header: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.donations.history(
      await this.sessions.subject(header),
      validate(z.uuid().optional(), cursor),
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('me/donations/:id/receipt')
  async receipt(
    @Headers('authorization') header: string,
    @Param('id') id: string,
  ) {
    return this.donations.receipt(
      await this.sessions.subject(header),
      validate(z.uuid(), id),
    );
  }

  @Post('donations/preview')
  async preview(
    @Headers('authorization') header: string,
    @Body() body: unknown,
  ) {
    const { campaignId, address } = validate(
      z.strictObject({ campaignId: z.uuid(), address: z.string().regex(/^G[A-Z2-7]{55}$/) }),
      body,
    );
    return this.donations.preview(
      await this.sessions.subject(header),
      campaignId,
      address,
    );
  }

  @Post('donations/prepare')
  async prepare(
    @Headers('authorization') header: string,
    @Headers('idempotency-key') key: string | undefined,
    @Body() body: unknown,
  ) {
    const input = validate(
      z.strictObject({ campaignId: z.uuid(), walletId: z.uuid(), amount: z.string().max(24) }),
      body,
    );
    const idemKey = validate(z.uuid(), key);
    return this.donations.prepare(
      await this.sessions.subject(header),
      input,
      idemKey,
    );
  }

  @Post('donations/submit')
  async submit(
    @Headers('authorization') header: string,
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { donationId, signedXdr } = validate(
      z.strictObject({
        donationId: z.uuid(),
        signedXdr: z.string().min(100).max(19000).regex(/^[A-Za-z0-9+/=]+$/),
      }),
      body,
    );
    const result = await this.donations.submit(
      await this.sessions.subject(header),
      { donationId },
      signedXdr,
    );
    response.status(202);
    return result;
  }

  @Post('campaigns/:id/contributions')
  async reconcile(
    @Headers('authorization') header: string,
    @Param('id') campaign: string,
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    const user = await this.sessions.subject(header);
    const { donationId } = validate(
      z.strictObject({ donationId: z.uuid() }),
      body,
    );
    const donation = await this.donations.reconcile(
      user,
      validate(z.uuid(), campaign),
      donationId,
    );
    response.status(donation.status === 'pending' ? 202 : 200);
    return donation;
  }
}
