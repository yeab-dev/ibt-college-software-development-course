import { FakeAiService } from './fake-ai.service.js';

describe('FakeAiService', () => {
  const ai = new FakeAiService();

  it('classifies without network or key', async () => {
    const res = await ai.complete({ system: 'triage', user: 'I was charged twice' });
    expect(JSON.parse(res.text).category).toBe('BILLING');
    expect(res.promptTokens).toBe(0);
  });
});
