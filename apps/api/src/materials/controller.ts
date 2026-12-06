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
} from '@nestjs/common';
import { z } from 'zod';
import { SessionSubject } from '../identity/session.port.js';
import { MaterialsService } from './service.js';
import { TrackingService } from './tracking.service.js';
import {
  chatBody,
  createContributionBody,
  createDistributionBody,
  createPackagesBody,
  createPledgeBody,
  createPointBody,
  receivePackageBody,
  receivePledgeBody,
  rejectRemainderBody,
} from './validation.js';

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new BadRequestException(issue?.message ?? 'Solicitud inválida');
  }
  return parsed.data;
}

@Controller('v1')
export class MaterialsController {
  constructor(
    @Inject(MaterialsService) private readonly materials: MaterialsService,
    @Inject(TrackingService) private readonly tracking: TrackingService,
    @Inject(SessionSubject) private readonly session: SessionSubject,
  ) {}

  @Get('campaigns/:id/needs')
  listNeeds(@Param('id') id: string) {
    parse(z.uuid(), id);
    return this.materials.listPublicNeeds(id);
  }

  @Get('campaigns/:id/material-points')
  listPoints(@Param('id') id: string) {
    parse(z.uuid(), id);
    return this.tracking.listPoints(id);
  }

  @Get('material-codes/:code')
  lookupCode(@Param('code') code: string) {
    return this.tracking.lookupCode(code);
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('material-pledges')
  async create(
    @Headers('authorization') header: string | undefined,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    return this.materials.createPledge(user, parse(createPledgeBody, body));
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('me/material-pledges')
  async mine(@Headers('authorization') header: string | undefined) {
    return this.materials.listMine(await this.session.subject(header));
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('me/material-pledges/:id')
  async mineOne(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
  ) {
    parse(z.uuid(), id);
    return this.materials.getMineDetail(
      await this.session.subject(header),
      id,
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/material-pledges/:id/cancel')
  async cancel(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    const note = parse(
      z.strictObject({ note: z.string().trim().max(1000).optional() }),
      body ?? {},
    ).note;
    return this.materials.cancelPending(
      await this.session.subject(header),
      id,
      note,
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/material-pledges/:id/in-transit')
  async inTransit(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
  ) {
    parse(z.uuid(), id);
    return this.materials.markInTransit(await this.session.subject(header), id);
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('me/campaigns/:id/material-pledges')
  async orgList(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
  ) {
    parse(z.uuid(), id);
    return this.materials.listForCampaignOrg(
      await this.session.subject(header),
      id,
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/material-pledges/:id/receive')
  async receive(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    return this.materials.receive(
      await this.session.subject(header),
      id,
      parse(receivePledgeBody, body),
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/material-pledges/:id/reject-remainder')
  async reject(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    const note = parse(rejectRemainderBody, body ?? {}).note;
    return this.materials.rejectRemainder(
      await this.session.subject(header),
      id,
      note,
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/campaigns/:id/material-points')
  async createPoint(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    return this.tracking.createPoint(
      await this.session.subject(header),
      id,
      parse(createPointBody, body),
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('material-contributions')
  async createContribution(
    @Headers('authorization') header: string | undefined,
    @Body() body: unknown,
  ) {
    return this.tracking.createContribution(
      await this.session.subject(header),
      parse(createContributionBody, body),
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('me/material-contributions')
  async myContributions(@Headers('authorization') header: string | undefined) {
    return this.tracking.listMine(await this.session.subject(header));
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('me/material-contributions/:id')
  async myContribution(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
  ) {
    parse(z.uuid(), id);
    return this.tracking.getMine(await this.session.subject(header), id);
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/material-contributions/:id/packages')
  async createPackages(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    return this.tracking.createPackages(
      await this.session.subject(header),
      id,
      parse(createPackagesBody, body),
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/material-contributions/:id/in-transit')
  async contributionInTransit(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
  ) {
    parse(z.uuid(), id);
    return this.tracking.markInTransit(await this.session.subject(header), id);
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/material-contributions/:id/cancel')
  async cancelContribution(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    const note = parse(
      z.strictObject({ note: z.string().trim().max(1000).optional() }),
      body ?? {},
    ).note;
    return this.tracking.cancelUnpacked(
      await this.session.subject(header),
      id,
      note,
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/material-packages/receive')
  async receivePackage(
    @Headers('authorization') header: string | undefined,
    @Body() body: unknown,
  ) {
    return this.tracking.receivePackage(
      await this.session.subject(header),
      parse(receivePackageBody, body),
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/campaigns/:id/material-distributions')
  async distribute(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    return this.tracking.distribute(
      await this.session.subject(header),
      id,
      parse(createDistributionBody, body),
    );
  }

  @Header('Cache-Control', 'private, no-store')
  @Get('me/material-contributions/:id/chat')
  async listChat(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
  ) {
    parse(z.uuid(), id);
    return this.tracking.listChat(await this.session.subject(header), id);
  }

  @Header('Cache-Control', 'private, no-store')
  @Post('me/material-contributions/:id/chat')
  async postChat(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    return this.tracking.postChat(
      await this.session.subject(header),
      id,
      parse(chatBody, body).body,
    );
  }
}
