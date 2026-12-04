import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Post,
} from '@nestjs/common';
import { organizationKinds } from '@humanitarian-platform/shared';
import { z } from 'zod';
import { IdentityService } from './service.js';
import { SupabaseSession } from './session.js';

const uuid = z.uuid(),
  label = z.string().trim().min(1).max(150);
const admin = z.strictObject({
  reason: z.string().trim().min(1).max(500),
  change: z.discriminatedUnion('op', [
    z.strictObject({
      op: z.literal('create'),
      name: label,
      kind: z.enum(organizationKinds),
      categories: z.array(label).max(30).default([]),
    }),
    z.strictObject({
      op: z.literal('status'),
      org: uuid,
      status: z.enum(['verified', 'pending', 'suspended']),
    }),
    z.strictObject({
      op: z.literal('member'),
      org: uuid,
      user: uuid,
      role: z.enum(['operator', 'viewer']),
      active: z.boolean(),
    }),
    z.strictObject({
      op: z.literal('profile'),
      user: uuid,
      active: z.boolean(),
    }),
    z.strictObject({
      op: z.literal('designate'),
      org: uuid,
      user: uuid,
      wallet: uuid,
    }),
  ]),
});
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new BadRequestException('Solicitud inválida');
  return parsed.data;
}
@Controller('v1')
export class IdentityController {
  constructor(
    @Inject(IdentityService) private readonly identity: IdentityService,
    @Inject(SupabaseSession) private readonly session: SupabaseSession,
  ) {}
  @Get('me') async me(@Headers('authorization') header?: string) {
    return this.identity.me(await this.session.subject(header));
  }
  @Get('organizations') organizations() {
    return this.identity.directory(false);
  }
  @Get('suppliers') suppliers() {
    return this.identity.directory(true);
  }
  @Post('admin/changes') async change(
    @Headers('authorization') header: string,
    @Body() body: unknown,
  ) {
    const actor = await this.session.subject(header);
    const data = parse(admin, body);
    return this.identity.administer(actor, data.reason, data.change);
  }
  @Post('me/wallets/challenges') async challenge(
    @Headers('authorization') header: string,
    @Body() body: unknown,
  ) {
    const actor = await this.session.subject(header);
    const data = parse(
      z.strictObject({
        network: z.literal('testnet'),
        address: z.string().length(56),
      }),
      body,
    );
    return this.identity.challenge(actor, data.address);
  }
  @Post('me/wallets/verify') async verify(
    @Headers('authorization') header: string,
    @Body() body: unknown,
  ) {
    const actor = await this.session.subject(header);
    const data = parse(
      z.strictObject({ id: uuid, signature: z.base64().length(88) }),
      body,
    );
    return this.identity.verify(actor, data.id, data.signature);
  }
}
