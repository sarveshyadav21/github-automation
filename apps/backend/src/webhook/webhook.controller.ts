import { Controller, Post, Req, Headers, HttpCode, HttpStatus } from '@nestjs/common';
import { Request } from 'express';
import { WebhookService } from './webhook.service';

@Controller('webhooks/github')
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  async handleWebhook(
    @Req() req: Request & { rawBody?: Buffer },
    @Headers('x-hub-signature-256') signature?: string,
    @Headers('x-github-delivery') deliveryId?: string,
    @Headers('x-github-event') eventType?: string,
  ) {
    const rawBodyBuffer = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    return this.webhookService.handleWebhook(
      rawBodyBuffer,
      signature,
      deliveryId,
      eventType,
    );
  }
}
