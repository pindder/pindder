import { AccountStatusValidatorMiddleware } from './account-status-validator.middleware';

describe('AccountStatusValidatorMiddleware', () => {
  it('should be defined', () => {
    expect(new AccountStatusValidatorMiddleware()).toBeDefined();
  });
});
