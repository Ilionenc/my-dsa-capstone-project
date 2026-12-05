import { createServer } from 'node:http';
import { config } from './config.js';
import { createApp } from './http/app.js';

const server = createServer(createApp());

server.listen(config.port, () => {
  console.log(`Event Ticketing server listening on http://localhost:${config.port}`);
});