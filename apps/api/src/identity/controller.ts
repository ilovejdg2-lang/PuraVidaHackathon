import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  LATAM_COUNTRY_CODES,
  organizationKinds,
} from '@humanitarian-platform/shared';
import { z } from 'zod';
import { geoPrefsBody } from '../materials/validation.js';
import { IdentityService } from './service.js';
import { SessionSubject } from './session.port.js';

const profileContactBody = z.strictObject({
  phone: z.string().trim().min(5).max(40),
  addressCity: z.string().trim().min(1).max(200),
  countryCode: z.enum(LATAM_COUNTRY_CODES),
});

const uuid = z.uuid(),
  label = z.string().trim().min(1).max(150),
  // Profile ids are provider subject ids (e.g. GitHub ids as strings), not
  // necessarily UUIDs; org/wallet ids stay as DB-generated UUIDs.
  ref = z.string().trim().min(1);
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
      user: ref,
      role: z.enum(['operator', 'viewer']),
      active: z.boolean(),
    }),
    z.strictObject({
      op: z.literal('profile'),
      user: ref,
      active: z.boolean(),
    }),
    z.strictObject({
      op: z.literal('designate'),
      org: uuid,
      user: ref,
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
    @Inject(SessionSubject) private readonly session: SessionSubject,
  ) {}
  @Get('me') async me(@Headers('authorization') header?: string) {
    return this.identity.me(await this.session.subject(header));
  }
  @Patch('me/profile') async patchProfile(
    @Headers('authorization') header: string | undefined,
    @Body() body: unknown,
  ) {
    const actor = await this.session.subject(header);
    return this.identity.updateProfileContact(
      actor,
      parse(profileContactBody, body),
    );
  }
  @Patch('me/geo-prefs') async patchGeoPrefs(
    @Headers('authorization') header: string | undefined,
    @Body() body: unknown,
  ) {
    const actor = await this.session.subject(header);
    return this.identity.updateGeoPrefs(actor, parse(geoPrefsBody, body));
  }
  @Get('organizations') organizations() {
    return this.identity.directory(false);
  }
  @Post('me/demo-organization') async createDemoOrganization(
    @Headers('authorization') header: string | undefined,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    const input = parse(z.strictObject({ name: z.string().trim().min(2).max(120) }), body);
    return this.identity.createDemoOrganization(user, input.name);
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

  @Post('me/organizations/:orgId/designation')
  async designateOwn(
    @Headers('authorization') header: string,
    @Param('orgId') orgId: string,
    @Body() body: unknown,
  ) {
    const actor = await this.session.subject(header);
    parse(uuid, orgId);
    const data = parse(
      z.strictObject({ walletId: uuid }),
      body,
    );
    return this.identity.designateOwnWallet(actor, orgId, data.walletId);
  }
}
