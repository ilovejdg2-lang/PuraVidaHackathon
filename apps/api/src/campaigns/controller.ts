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
  Query,
} from '@nestjs/common';
import { z } from 'zod';
import { CampaignsService } from './service.js';
import { SupabaseSession } from '../identity/session.js';
import {
  contributionBody,
  createCampaignBody,
  escrowBody,
  listQuery,
  statusBody,
  updateCampaignBody,
} from './validation.js';

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new BadRequestException(
      issue?.message ?? 'Solicitud inválida',
    );
  }
  return parsed.data;
}

@Controller('v1')
export class CampaignsController {
  constructor(
    @Inject(CampaignsService) private readonly campaigns: CampaignsService,
    @Inject(SupabaseSession) private readonly session: SupabaseSession,
  ) {}

  @Get('campaigns')
  list(@Query() query: Record<string, string | undefined>) {
    return this.campaigns.listPublic(parse(listQuery, query));
  }

  @Get('campaigns/:id')
  get(@Param('id') id: string) {
    parse(z.uuid(), id);
    return this.campaigns.getPublic(id);
  }

  @Get('me/campaigns')
  async mine(@Headers('authorization') header?: string) {
    return this.campaigns.listMine(await this.session.subject(header));
  }

  @Get('me/campaigns/:id')
  async mineOne(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
  ) {
    parse(z.uuid(), id);
    return this.campaigns.getMine(await this.session.subject(header), id);
  }

  @Post('campaigns')
  async create(
    @Headers('authorization') header: string | undefined,
    @Body() body: unknown,
  ) {
    const actor = await this.session.subject(header);
    return this.campaigns.create(actor, parse(createCampaignBody, body));
  }

  @Patch('campaigns/:id')
  async update(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    const actor = await this.session.subject(header);
    return this.campaigns.update(actor, id, parse(updateCampaignBody, body));
  }

  @Post('campaigns/:id/status')
  async status(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    const actor = await this.session.subject(header);
    const data = parse(statusBody, body);
    return this.campaigns.transition(actor, id, data.status, data.reason);
  }

  @Post('campaigns/:id/escrow')
  async escrow(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    const actor = await this.session.subject(header);
    const data = parse(escrowBody, body);
    return this.campaigns.updateEscrow(
      actor,
      id,
      data.escrowStatus,
      data.escrowContractId,
    );
  }

  @Post('campaigns/:id/contributions')
  async contribute(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    const actor = await this.session.subject(header);
    const data = parse(contributionBody, body);
    return this.campaigns.recordContribution(actor, id, data);
  }
}
