export function createRouter() {
  const routes = [];

  function add(method, path, handler) {
    if (typeof method !== 'string' || typeof path !== 'string' || typeof handler !== 'function') {
      throw new TypeError('A route needs a method, path, and handler.');
    }

    const segments = path.split('/').filter(Boolean);
    routes.push({
      method: method.toUpperCase(),
      path,
      segments,
      handler,
    });
  }

  function match(method, path) {
    const requestSegments = path.split('/').filter(Boolean);

    for (const route of routes) {
      if (route.method !== method.toUpperCase()) continue;
      if (route.segments.length !== requestSegments.length) continue;

      const params = {};
      let matches = true;

      for (let index = 0; index < route.segments.length; index += 1) {
        const routePart = route.segments[index];
        const requestPart = requestSegments[index];

        if (routePart.startsWith(':')) {
          params[routePart.slice(1)] = decodeURIComponent(requestPart);
        } else if (routePart !== requestPart) {
          matches = false;
          break;
        }
      }

      if (matches) {
        return { handler: route.handler, params };
      }
    }

    return null;
  }

  return { add, match };
}