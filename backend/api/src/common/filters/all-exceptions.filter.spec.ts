import { ArgumentsHost, BadRequestException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

function createMockHost(url = '/api/v1/test') {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const request = { method: 'GET', originalUrl: url, url, requestId: 'req-123' };
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => request,
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  it('formats HttpException with status, message, path, and requestId', () => {
    const { host, status, json } = createMockHost('/api/v1/matches');
    filter.catch(new BadRequestException(['field must not be empty']), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        path: '/api/v1/matches',
        requestId: 'req-123',
        message: ['field must not be empty'],
      }),
    );
  });

  it('masks internal error details on non-HTTP exceptions', () => {
    const { host, status, json } = createMockHost('/api/v1/health/ready');
    filter.catch(new Error('sensitive postgres password error'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const body = json.mock.calls[0][0];
    expect(body.message).toBe('An unexpected error occurred');
    expect(JSON.stringify(body)).not.toContain('password');
  });
});
