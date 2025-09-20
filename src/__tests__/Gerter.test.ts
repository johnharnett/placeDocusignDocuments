import { Greeter,sendDeclaration } from '../index';

// Mock the envelope generator to avoid live API calls
// Important: resolve the real lib path so the mock matches index.ts import
jest.mock('../../lib/envelopeApi', () => ({
  generateEnvelope: jest.fn(async () => ({ envelopeId: 'mock-env-123' }))
}));

jest.setTimeout(10000)

test.skip('My Greeter', () => {
	  return Greeter('Carl').then((data: string) => {
	    expect(data).toBe('Hello Carl');
	})
});




test('sendDeclaration (mocked)', async () => {
  const documentBase64 = 'JVBERi0xLjcK...';
  const declaration = [
    { documentBase64, name: 'hi', fileExtension: 'pdf', documentId: '1' }
  ];
  const result = await sendDeclaration(declaration, {
    recipients: {
      signerEmail: 'signer@example.com',
      signerName: 'Signer Name',
      ccEmail: 'cc@example.com',
      ccName: 'CC Name',
    },
    // status optional; tabs optional
  });
  expect(result).toHaveProperty('envelopeId', 'mock-env-123');
});
