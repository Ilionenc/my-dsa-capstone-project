const parsedPort = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
  throw new Error('PORT must be a whole number between 1 and 65535.');
}

export const config = {
  port: parsedPort,
};