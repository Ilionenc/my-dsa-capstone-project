export function createMockPaymentGateway() {
  return {
    async charge({ decline = false } = {}) {
      if (typeof decline !== 'boolean') {
        throw new TypeError('decline must be a boolean.');
      }

      return decline
        ? { success: false, reason: 'PAYMENT_DECLINED' }
        : { success: true };
    },
  };
}