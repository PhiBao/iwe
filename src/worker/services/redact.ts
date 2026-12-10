const BANK_HOST = /(gtbank|accessbank|zenithbank|ubagroup|opay|palmpay|moniepoint|kuda|firstbank|stanbicibtc|unionbank|wemabank|fidelitybank|sterlingbank|polarisbank|providusbank|titanbank|jaizbank|keystonebank)/i;

/** Masks account numbers and non-bank links before any text leaves for the LLM. */
export function redactPII(text: string): string {
  return text
    .replace(/\b\d{10,}\b/g, (m) => `${'*'.repeat(Math.max(0, m.length - 4))}${m.slice(-4)}`)
    .replace(/https?:\/\/\S+/g, (url) => {
      try {
        return BANK_HOST.test(new URL(url).hostname) ? url : '[link removed]';
      } catch {
        return '[link removed]';
      }
    });
}

/** Masks account-number-like runs for display. */
export function maskAccountNumbers(text: string): string {
  return text.replace(/\b\d{10,}\b/g, (m) => `${'*'.repeat(Math.max(0, m.length - 4))}${m.slice(-4)}`);
}
