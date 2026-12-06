import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { z } from 'zod';
import { SessionSubject } from '../identity/session.port.js';
import { TransparencyService } from './service.js';
import {
  confirmDisbursementBody,
  createDisbursementBody,
  createEvidenceBody,
  disbursementStatusBody,
  movementsQuery,
} from './validation.js';

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new BadRequestException(
      parsed.error.issues[0]?.message ?? 'Solicitud inválida',
    );
  }
  return parsed.data;
}

@Controller('v1')
export class TransparencyController {
  constructor(
    @Inject(TransparencyService)
    private readonly transparency: TransparencyService,
    @Inject(SessionSubject) private readonly session: SessionSubject,
  ) {}

  @Get('campaigns/:id/transparency')
  overview(@Param('id') id: string) {
    parse(z.uuid(), id);
    return this.transparency.getTransparency(id);
  }

  @Get('campaigns/:id/movements')
  movements(
    @Param('id') id: string,
    @Query() query: Record<string, string | undefined>,
  ) {
    parse(z.uuid(), id);
    return this.transparency.listMovements(id, parse(movementsQuery, query));
  }

  @Get('campaigns/:id/disbursements')
  disbursements(@Param('id') id: string) {
    parse(z.uuid(), id);
    return this.transparency.listDisbursements(id);
  }

  @Get('campaigns/:id/evidences')
  evidences(@Param('id') id: string) {
    parse(z.uuid(), id);
    return this.transparency.listPublicEvidences(id);
  }

  @Post('campaigns/:id/disbursements')
  async createDisbursement(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    const actor = await this.session.subject(header);
    return this.transparency.createDisbursement(
      actor,
      id,
      parse(createDisbursementBody, body),
    );
  }

  @Post('campaigns/:id/disbursements/:disbursementId/status')
  async status(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Param('disbursementId') disbursementId: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    parse(z.uuid(), disbursementId);
    const actor = await this.session.subject(header);
    const data = parse(disbursementStatusBody, body);
    return this.transparency.transitionDisbursement(
      actor,
      id,
      disbursementId,
      data.status,
      data.reason,
      data.reviewNote,
    );
  }

  @Post('campaigns/:id/disbursements/:disbursementId/confirm')
  async confirm(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Param('disbursementId') disbursementId: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    parse(z.uuid(), disbursementId);
    const actor = await this.session.subject(header);
    const data = parse(confirmDisbursementBody, body);
    return this.transparency.confirmDisbursement(
      actor,
      id,
      disbursementId,
      data.txHash,
      data.operationIndex,
      data.reason,
    );
  }

  @Post('campaigns/:id/evidences')
  async evidence(
    @Headers('authorization') header: string | undefined,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    parse(z.uuid(), id);
    const actor = await this.session.subject(header);
    return this.transparency.createEvidence(
      actor,
      id,
      parse(createEvidenceBody, body),
    );
  }
}
