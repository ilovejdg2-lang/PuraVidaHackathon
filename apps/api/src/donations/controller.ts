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
import { SupabaseSession } from '../identity/session.js';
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
    @Inject(SupabaseSession) private readonly sessions: SupabaseSession,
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
