import { randomUUID } from 'node:crypto';

export function createMockPaymentGateway() {
  const refunds = new Map();

  return {
    async charge({ decline = false } = {}) {
      if (typeof decline !== 'boolean') {
        throw new TypeError('decline must be a boolean.');
      }

      return decline
        ? { success: false, reason: 'PAYMENT_DECLINED' }
        : { success: true };
    },

    async refund({ reference, amountCents } = {}) {
      if (typeof reference !== 'string' || !reference) {
        throw new TypeError('A booking reference is required for a refund.');
      }
      if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
        throw new TypeError('Refund amount must be whole non-negative cents.');
      }

      if (!refunds.has(reference)) {
        refunds.set(reference, {
          success: true,
          refundId: randomUUID(),
          reference,
          amountCents,
        });
      }
      return refunds.get(reference);
    },

    listRefunds() {
      return [...refunds.values()];
    },
  };
}
