import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common';
import { EventsService } from './events.service';
import { AuthGuard } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';

@Controller('api/events')
@UseGuards(AuthGuard)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  getUserEvents(
    @CurrentUser() user: any,
    @Query('repositoryId') repositoryId?: string,
    @Query('status') status?: string,
    @Query('eventType') eventType?: string,
  ) {
    return this.eventsService.getUserEvents(user.id, {
      repositoryId,
      status,
      eventType,
    });
  }

  @Get(':id')
  getEventDetail(@CurrentUser() user: any, @Param('id') id: string) {
    return this.eventsService.getEventDetail(user.id, id);
  }

  @Post(':id/retry')
  retryEvent(@CurrentUser() user: any, @Param('id') id: string) {
    return this.eventsService.retryEvent(user.id, id);
  }
}
