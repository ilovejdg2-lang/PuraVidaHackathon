import { Controller, Get } from '@nestjs/common';

/**
 * Public readiness probe for Render / load balancers.
 * Do not include secrets, connection strings, or internal stack traces.
 */
@Controller('v1')
export class HealthController {
  @Get('health')
  health() {
    return {
      ok: true,
      service: 'humanitarian-api',
      time: new Date().toISOString(),
    };
  }
}
