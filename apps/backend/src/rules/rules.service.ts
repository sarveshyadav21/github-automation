import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

export interface RuleCondition {
  field: 'title' | 'body' | 'author' | 'action' | 'label';
  operator: 'contains' | 'equals' | 'starts_with' | 'ends_with' | 'exists';
  value: string;
}

export interface RuleAction {
  type: 'ADD_LABEL' | 'POST_COMMENT' | 'SLACK_NOTIFY' | 'AI_TRIAGE';
  value?: string;
  template?: string;
}

@Injectable()
export class RulesService {
  constructor(private readonly prisma: PrismaService) {}

  private validateRulePayload(data: {
    eventType: string;
    triggerCondition: RuleCondition;
    actions: RuleAction[];
  }) {
    const allowedEvents = ['issues', 'pull_request'];
    if (!allowedEvents.includes(data.eventType)) {
      throw new BadRequestException(`Event type must be one of: ${allowedEvents.join(', ')}`);
    }

    const allowedFields = ['title', 'body', 'author', 'action', 'label'];
    const allowedOperators = ['contains', 'equals', 'starts_with', 'ends_with', 'exists'];
    if (
      !data.triggerCondition ||
      !allowedFields.includes(data.triggerCondition.field) ||
      !allowedOperators.includes(data.triggerCondition.operator)
    ) {
      throw new BadRequestException('Invalid trigger condition specification.');
    }

    const allowedActionTypes = ['ADD_LABEL', 'POST_COMMENT', 'SLACK_NOTIFY', 'AI_TRIAGE'];
    if (!Array.isArray(data.actions) || data.actions.length === 0) {
      throw new BadRequestException('At least one valid action must be provided.');
    }

    for (const act of data.actions) {
      if (!allowedActionTypes.includes(act.type)) {
        throw new BadRequestException(`Invalid action type: ${act.type}`);
      }
    }
  }

  async getRepositoryRules(userId: string, repositoryId?: string) {
    const whereClause: any = {
      repository: { userId },
    };
    if (repositoryId) {
      whereClause.repositoryId = repositoryId;
    }

    return this.prisma.rule.findMany({
      where: whereClause,
      include: {
        repository: {
          select: { id: true, fullName: true, name: true, owner: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createRule(
    userId: string,
    data: {
      repositoryId: string;
      name: string;
      description?: string;
      eventType: string;
      triggerCondition: RuleCondition;
      actions: RuleAction[];
    },
  ) {
    // Check repository ownership
    const repo = await this.prisma.repository.findUnique({
      where: { id: data.repositoryId },
    });

    if (!repo) {
      throw new NotFoundException('Target repository not found.');
    }

    if (repo.userId !== userId) {
      throw new ForbiddenException('Not authorized to create rules for this repository.');
    }

    this.validateRulePayload(data);

    return this.prisma.rule.create({
      data: {
        repositoryId: data.repositoryId,
        name: data.name,
        description: data.description || null,
        eventType: data.eventType,
        triggerCondition: data.triggerCondition as any,
        actions: data.actions as any,
        enabled: true,
      },
    });
  }

  async updateRule(
    userId: string,
    ruleId: string,
    data: {
      name?: string;
      description?: string;
      eventType?: string;
      triggerCondition?: RuleCondition;
      actions?: RuleAction[];
      enabled?: boolean;
    },
  ) {
    const existing = await this.prisma.rule.findUnique({
      where: { id: ruleId },
      include: { repository: true },
    });

    if (!existing) {
      throw new NotFoundException('Rule not found.');
    }

    if (existing.repository.userId !== userId) {
      throw new ForbiddenException('Not authorized to update this rule.');
    }

    if (data.eventType || data.triggerCondition || data.actions) {
      this.validateRulePayload({
        eventType: data.eventType || existing.eventType,
        triggerCondition: data.triggerCondition || (existing.triggerCondition as any),
        actions: data.actions || (existing.actions as any),
      });
    }

    return this.prisma.rule.update({
      where: { id: ruleId },
      data: {
        name: data.name ?? existing.name,
        description: data.description !== undefined ? data.description : existing.description,
        eventType: data.eventType ?? existing.eventType,
        triggerCondition: data.triggerCondition ? (data.triggerCondition as any) : undefined,
        actions: data.actions ? (data.actions as any) : undefined,
        enabled: data.enabled !== undefined ? data.enabled : existing.enabled,
      },
    });
  }

  async deleteRule(userId: string, ruleId: string) {
    const existing = await this.prisma.rule.findUnique({
      where: { id: ruleId },
      include: { repository: true },
    });

    if (!existing) {
      throw new NotFoundException('Rule not found.');
    }

    if (existing.repository.userId !== userId) {
      throw new ForbiddenException('Not authorized to delete this rule.');
    }

    await this.prisma.rule.delete({ where: { id: ruleId } });
    return { success: true };
  }

  /**
   * Rule Evaluation Engine (used by Queue Worker Process)
   */
  evaluateRule(rule: { triggerCondition: any }, eventPayload: any): boolean {
    const cond = rule.triggerCondition as RuleCondition;
    if (!cond || !cond.field || !cond.operator) return false;

    let targetValue = '';
    const issueOrPr = eventPayload.issue || eventPayload.pull_request;

    switch (cond.field) {
      case 'title':
        targetValue = issueOrPr?.title || '';
        break;
      case 'body':
        targetValue = issueOrPr?.body || '';
        break;
      case 'author':
        targetValue = issueOrPr?.user?.login || eventPayload.sender?.login || '';
        break;
      case 'action':
        targetValue = eventPayload.action || '';
        break;
      case 'label':
        if (Array.isArray(issueOrPr?.labels)) {
          return issueOrPr.labels.some(
            (l: any) => l.name.toLowerCase() === (cond.value || '').toLowerCase(),
          );
        }
        return false;
      default:
        return false;
    }

    const val = (cond.value || '').toLowerCase();
    const target = targetValue.toLowerCase();

    switch (cond.operator) {
      case 'contains':
        return target.includes(val);
      case 'equals':
        return target === val;
      case 'starts_with':
        return target.startsWith(val);
      case 'ends_with':
        return target.endsWith(val);
      case 'exists':
        return targetValue.trim().length > 0;
      default:
        return false;
    }
  }
}
