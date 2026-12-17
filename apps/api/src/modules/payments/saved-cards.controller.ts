import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { SavedCardsService } from './saved-cards.service';

class AddCardDto {
  /** One-time nonce from the gateway's client SDK. Raw card numbers never reach our API. */
  @IsString()
  @Matches(/^nonce_[A-Za-z0-9_]+$/)
  cardNonce: string;

  @IsOptional()
  @IsBoolean()
  makeDefault?: boolean;
}

@Controller('me/cards')
export class SavedCardsController {
  constructor(private readonly cards: SavedCardsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.cards.list(user.id);
  }

  @Post()
  add(@CurrentUser() user: AuthUser, @Body() dto: AddCardDto) {
    return this.cards.add(user.id, dto.cardNonce, dto.makeDefault);
  }

  @Post(':id/default')
  @HttpCode(200)
  makeDefault(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.cards.setDefault(user.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.cards.remove(id);
  }
}
