import { verifyGitHubWebhookSignature } from '../common/crypto.util';
import * as crypto from 'crypto';

describe('Webhook Security & Signature Verification', () => {
  const secret = 'super-secret-webhook-key-12345';
  const rawBody = Buffer.from(JSON.stringify({ action: 'opened', issue: { title: 'Test Bug' } }));

  it('should return true for valid HMAC SHA-256 signature', () => {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(rawBody);
    const validSignature = `sha256=${hmac.digest('hex')}`;

    const isValid = verifyGitHubWebhookSignature(rawBody, validSignature, secret);
    expect(isValid).toBe(true);
  });

  it('should return false for invalid HMAC SHA-256 signature', () => {
    const invalidSignature = 'sha256=11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff';
    const isValid = verifyGitHubWebhookSignature(rawBody, invalidSignature, secret);
    expect(isValid).toBe(false);
  });

  it('should return false when signature header is missing', () => {
    const isValid = verifyGitHubWebhookSignature(rawBody, undefined, secret);
    expect(isValid).toBe(false);
  });

  it('should return false when secret is empty', () => {
    const isValid = verifyGitHubWebhookSignature(rawBody, 'sha256=123', '');
    expect(isValid).toBe(false);
  });
});
