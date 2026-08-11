import { RulesService } from '../rules/rules.service';

describe('Rules Service Evaluator Engine', () => {
  let rulesService: RulesService;

  beforeEach(() => {
    rulesService = new RulesService(null as any);
  });

  it('should match rule when title contains target keyword', () => {
    const rule = {
      triggerCondition: {
        field: 'title' as const,
        operator: 'contains' as const,
        value: 'bug',
      },
    };

    const eventPayload = {
      issue: {
        title: 'Critical memory leak bug in auth',
      },
    };

    const matches = rulesService.evaluateRule(rule, eventPayload);
    expect(matches).toBe(true);
  });

  it('should not match rule when title does not contain keyword', () => {
    const rule = {
      triggerCondition: {
        field: 'title' as const,
        operator: 'contains' as const,
        value: 'bug',
      },
    };

    const eventPayload = {
      issue: {
        title: 'Documentation update for README',
      },
    };

    const matches = rulesService.evaluateRule(rule, eventPayload);
    expect(matches).toBe(false);
  });

  it('should match rule on author equals operator', () => {
    const rule = {
      triggerCondition: {
        field: 'author' as const,
        operator: 'equals' as const,
        value: 'octocat-dev',
      },
    };

    const eventPayload = {
      issue: {
        user: { login: 'octocat-dev' },
      },
    };

    const matches = rulesService.evaluateRule(rule, eventPayload);
    expect(matches).toBe(true);
  });
});
