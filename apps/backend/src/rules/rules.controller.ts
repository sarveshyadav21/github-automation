import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { RulesService, RuleCondition, RuleAction } from './rules.service';
import { AuthGuard } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';

@Controller('api/rules')
@UseGuards(AuthGuard)
export class RulesController {
  constructor(private readonly rulesService: RulesService) {}

  @Get()
  getRepositoryRules(
    @CurrentUser() user: any,
    @Query('repositoryId') repositoryId?: string,
  ) {
    return this.rulesService.getRepositoryRules(user.id, repositoryId);
  }

  @Post()
  createRule(
    @CurrentUser() user: any,
    @Body()
    body: {
      repositoryId: string;
      name: string;
      description?: string;
      eventType: string;
      triggerCondition: RuleCondition;
      actions: RuleAction[];
    },
  ) {
    return this.rulesService.createRule(user.id, body);
  }

  @Patch(':id')
  updateRule(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body()
    body: {
      name?: string;
      description?: string;
      eventType?: string;
      triggerCondition?: RuleCondition;
      actions?: RuleAction[];
      enabled?: boolean;
    },
  ) {
    return this.rulesService.updateRule(user.id, id, body);
  }

  @Delete(':id')
  deleteRule(@CurrentUser() user: any, @Param('id') id: string) {
    return this.rulesService.deleteRule(user.id, id);
  }
}
