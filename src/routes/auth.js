import { requireUser } from '../http/guards.js';

export function registerAuthRoutes(router, authService) {
  router.add('POST', '/api/auth/signup', async (_request, body) => ({
    statusCode: 201,
    body: await authService.signup(body),
  }));

  router.add('POST', '/api/auth/login', async (_request, body) => ({
    statusCode: 200,
    body: await authService.login(body),
  }));

  router.add('GET', '/api/auth/me', async (request) => {
    const user = requireUser(request);

    return {
      statusCode: 200,
      body: await authService.getCurrentUser(user.id),
    };
  });
}