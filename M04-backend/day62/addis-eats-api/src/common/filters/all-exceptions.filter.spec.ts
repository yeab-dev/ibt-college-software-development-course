import { Logger, type ArgumentsHost } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

describe('AllExceptionsFilter', () => {
  it('turns an unrecognised TypeError into a generic five-field 500', () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({
          url: '/api/v1/orders',
          headers: { 'x-request-id': 'req-58' },
        }),
      }),
    } as unknown as ArgumentsHost;

    new AllExceptionsFilter().catch(
      new TypeError('secret /home/yeab/private.sql'),
      host,
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Internal server error',
      path: '/api/v1/orders',
      timestamp: expect.any(String),
      requestId: 'req-58',
    });
    expect(error).toHaveBeenCalled();
    expect(JSON.stringify(json.mock.calls[0])).not.toContain('private.sql');
    error.mockRestore();
  });
});
