import test from 'node:test';
import assert from 'node:assert/strict';
import { signTicketToken, verifyTicketToken } from '../src/lib/ticketToken.js';
import { toCanvas } from '../public/js/qr.js';

const secret = 'ticket-token-test-secret-with-enough-length-123';
process.env.JWT_SECRET ??= 'build-9-login-test-key-that-is-not-the-ticket-key';

test('ticket code payload contains only reference and issued-at time', () => {
  const code = signTicketToken('A1B2C3D4', { secret, now: Date.parse('2027-01-01T00:00:00Z') });
  const payload = JSON.parse(Buffer.from(code.split('.')[0], 'base64url').toString('utf8'));
  assert.deepEqual(Object.keys(payload).sort(), ['iat', 'reference']);
  assert.deepEqual(verifyTicketToken(code, { secret }), { reference: 'A1B2C3D4', iat: 1798761600 });
});

test('ticket code signature rejects edits and a different signing secret', () => {
  const code = signTicketToken('A1B2C3D4', { secret });
  const changed = code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A');
  assert.throws(() => verifyTicketToken(changed, { secret }), { code: 'INVALID' });
  assert.throws(() => verifyTicketToken(code, { secret: 'a-separate-secret-long-enough-123456' }), { code: 'INVALID' });
});

test('ticket signing refuses to reuse the login-token secret', () => {
  assert.throws(() => signTicketToken('A1B2C3D4', { secret: process.env.JWT_SECRET }), /different from JWT_SECRET/);
});

test('QR encoder renders the signed ticket code to a canvas', () => {
  const previousCanvasType = globalThis.HTMLCanvasElement;
  globalThis.HTMLCanvasElement = class HTMLCanvasElement {};
  try {
    const painted = [];
    const canvas = new globalThis.HTMLCanvasElement();
    canvas.getContext = () => ({
      fillRect: (...args) => painted.push(args),
      set fillStyle(value) { this.color = value; },
    });
    const code = signTicketToken('A1B2C3D4', { secret });
    toCanvas(canvas, code);
    assert.ok(canvas.width >= 200);
    assert.equal(canvas.width, canvas.height);
    assert.ok(painted.length > 100);
  } finally {
    if (previousCanvasType === undefined) delete globalThis.HTMLCanvasElement;
    else globalThis.HTMLCanvasElement = previousCanvasType;
  }
});
