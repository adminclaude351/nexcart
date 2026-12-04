import {
  Body,
  Controller,
  ForbiddenException,
  Headers,
  HttpCode,
  Post,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import type { Request } from 'express';
import { IsInt, IsString, Min } from 'class-validator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { CheckoutDto } from './checkout.dto';
import { GatewayEvent, PAYMENT_SIGNATURE_HEADER } from './gateway/payment-gateway';
import { signPayload } from './gateway/signature';
import { PaymentsService } from './payments.service';

class SimulateCaptureDto {
  @IsString() intentId: string;
  @IsInt() @Min(1) amountMinor: number;
}

@Public()
@Controller()
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly config: ConfigService,
  ) {}

  @Post('checkout')
  checkout(
    @Req() req: Request & { user?: AuthUser },
    @Body() dto: CheckoutDto,
    @Headers('x-cart-token') guestToken?: string,
  ) {
    const owner = req.user ? { userId: req.user.id } : { guestToken };
    return this.payments.checkout(req.user, owner, dto);
  }

  @Post('payments/webhook')
  @HttpCode(200)
  webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers(PAYMENT_SIGNATURE_HEADER) signature?: string,
  ) {
    return this.payments.handleWebhook(req.rawBody, signature);
  }

  /** Dev only: pretend the gateway captured a payment, so the web/mobile checkout can be tested end to end. */
  @Post('payments/dev/simulate-capture')
  @HttpCode(200)
  simulate(@Body() dto: SimulateCaptureDto) {
    if (process.env.NODE_ENV === 'production') throw new ForbiddenException();
    const event: GatewayEvent = {
      id: `evt_${randomUUID()}`,
      type: 'payment.captured',
      createdAt: new Date().toISOString(),
      data: { intentId: dto.intentId, amountMinor: Number(dto.amountMinor) },
    };
    const raw = Buffer.from(JSON.stringify(event));
    const sig = signPayload(raw, this.config.get<string>('payments.webhookSecret') ?? '');
    return this.payments.handleWebhook(raw, sig);
  }
}
