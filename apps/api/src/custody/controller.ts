import { BadRequestException, Body, Controller, Get, Headers, Inject, Param, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { SessionSubject } from '../identity/session.port.js';
import { CustodyService } from './service.js';
import { AutoReleaseService } from './auto-release.service.js';

const uuid = z.uuid();
const requestBody = z.strictObject({
  justification: z.string().trim().min(20).max(4000),
  evidenceIds: z.array(uuid).min(1).max(20).refine((ids) => new Set(ids).size === ids.length),
  // Opción 1 (issue #28): organización de proveedor aprobado como destinatario del
  // earmark. Opcional; si se omite, el destinatario es la custodia de la organización.
  supplierOrgId: z.uuid().optional(),
});
const walletBody = z.strictObject({ address: z.string().regex(/^G[A-Z2-7]{55}$/) });
const signedBody = z.strictObject({ signedXdr: z.base64().min(100).max(20000) });
const deployBody = z.strictObject({
  signer: walletBody.shape.address,
  admin: walletBody.shape.address,
  approver: walletBody.shape.address.optional(),
  releaseSigner: walletBody.shape.address.optional(),
  disputeResolver: walletBody.shape.address.optional(),
  platform: walletBody.shape.address.optional(),
  autoReleaseTestnet: z.boolean().optional(),
});
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException(result.error.issues[0]?.message ?? 'Solicitud inválida');
  return result.data;
}

@Controller('v1/campaigns/:campaignId/custody')
export class CustodyController {
  constructor(
    @Inject(CustodyService) private readonly custody: CustodyService,
    @Inject(SessionSubject) private readonly session: SessionSubject,
    @Inject(AutoReleaseService) private readonly autoRelease: AutoReleaseService,
  ) {}

  @Get('auto-release') async autoReleaseStatus(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
  ) {
    const user = await this.session.subject(header);
    return this.autoRelease.status(user, parse(uuid, id));
  }

  @Get('deploy/roles') async deployRoles(@Headers('authorization') header: string | undefined) {
    await this.session.subject(header);
    return this.custody.demoEscrowRoles();
  }

  @Post('deploy/prepare') async prepareDeploy(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    return this.custody.prepareDeploy(user, parse(uuid, id), parse(deployBody, body));
  }

  @Post('deploy/submit') async submitDeploy(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    return this.custody.submitDeploy(user, parse(uuid, id), parse(signedBody, body).signedXdr);
  }

  @Post('deploy/reconcile') async reconcileDeploy(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
  ) {
    const user = await this.session.subject(header);
    return this.custody.reconcileDeploy(user, parse(uuid, id));
  }

  @Get('balances') balances(@Param('campaignId') id: string) {
    return this.custody.balances(parse(uuid, id));
  }

  @Get('evidences') async evidences(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
  ) {
    return this.custody.evidences(await this.session.subject(header), parse(uuid, id));
  }

  @Post('evidences/upload') async uploadEvidence(
    @Headers('authorization') header: string | undefined,
    @Headers('content-type') contentType: string | undefined,
    @Param('campaignId') id: string,
    @Query('title') title: string,
    @Query('description') description: string,
    @Req() request: Request,
  ) {
    const user = await this.session.subject(header);
    const kind = parse(z.enum(['image/jpeg', 'image/png', 'application/pdf']), contentType);
    const name = parse(z.string().trim().min(1).max(200), title);
    const detail = parse(z.string().trim().min(1).max(4000), description);
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array);
      size += bytes.length;
      if (size > 5 * 1024 * 1024) throw new BadRequestException('Archivo demasiado grande (máximo 5 MB)');
      chunks.push(bytes);
    }
    return this.custody.uploadEvidence(user, parse(uuid, id), name, detail, kind, Buffer.concat(chunks));
  }

  @Post('releases') async request(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    const input = parse(requestBody, body);
    return this.custody.request(user, parse(uuid, id), input.justification, input.evidenceIds, input.supplierOrgId);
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

  @Post('releases/:releaseId/approval/prepare') async prepareApproval(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Param('releaseId') releaseId: string,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    return this.custody.prepareApproval(user, parse(uuid, id), parse(uuid, releaseId), parse(walletBody, body).address);
  }

  @Post('releases/:releaseId/approval/submit') async submitApproval(
    @Headers('authorization') header: string | undefined,
    @Param('campaignId') id: string,
    @Param('releaseId') releaseId: string,
    @Body() body: unknown,
  ) {
    const user = await this.session.subject(header);
    return this.custody.submitApproval(user, parse(uuid, id), parse(uuid, releaseId), parse(signedBody, body).signedXdr);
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
