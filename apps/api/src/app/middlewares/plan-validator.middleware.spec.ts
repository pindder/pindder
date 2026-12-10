import { PlanValidatorMiddleware } from './plan-validator.middleware';

describe('PlanValidatorMiddleware', () => {
  it('should be defined', () => {
    expect(new PlanValidatorMiddleware()).toBeDefined();
  });
});
