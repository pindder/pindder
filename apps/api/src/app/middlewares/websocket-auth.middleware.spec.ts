import { WebsocketAuthMiddleware } from './websocket-auth.middleware';

describe('WebsocketAuthMiddleware', () => {
  it('should be defined', () => {
    expect(new WebsocketAuthMiddleware()).toBeDefined();
  });
});
