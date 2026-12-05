import { BadRequestException, Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { SupabaseSession } from '../identity/session.js';
import { CustodyService } from './service.js';

const uuid = z.uuid();
const requestBody = z.strictObject({
  justification: z.string().trim().min(20).max(4000),
  evidenceIds: z.array(uuid).min(1).max(20).refine((ids) => new Set(ids).size === ids.length),
});
const walletBody = z.strictObject({ address: z.string().regex(/^G[A-Z2-7]{55}$/) });
const signedBody = z.strictObject({ signedXdr: z.base64().min(100).max(20000) });
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException(result.error.issues[0]?.message ?? 'Solicitud inválida');
  return result.data;
}

@Controller('v1/campaigns/:campaignId/custody')
export class CustodyController {
  constructor(
    @Inject(CustodyService) private readonly custody: CustodyService,
    @Inject(SupabaseSession) private readonly session: SupabaseSession,
  ) {}

  @Get('balances') balances(@Param('campaignId') id: string) {
    return this.custody.balances(parse(uuid, id));
  }

  @Post('releases') async request(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    const input = parse(requestBody, body);
    return this.custody.request(user, parse(uuid, id), input.justification, input.evidenceIds);
  }

  @Post('releases/:releaseId/review') async review(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Param('releaseId') releaseId: string,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    return this.custody.review(user, parse(uuid, id), parse(uuid, releaseId), parse(walletBody, body).address);
  }

  @Post('releases/:releaseId/prepare') async prepare(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Param('releaseId') releaseId: string,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    return this.custody.prepare(user, parse(uuid, id), parse(uuid, releaseId), parse(walletBody, body).address);
  }

  @Post('releases/:releaseId/submit') async submit(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Param('releaseId') releaseId: string,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    return this.custody.submit(user, parse(uuid, id), parse(uuid, releaseId), parse(signedBody, body).signedXdr);
  }

  @Post('releases/:releaseId/reconcile') async reconcile(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Param('releaseId') releaseId: string,
  ) {
    const user = await this.session.subject(header);
    return this.custody.reconcile(user, parse(uuid, id), parse(uuid, releaseId));
  }
}
