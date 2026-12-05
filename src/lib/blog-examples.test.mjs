import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CORE_SCHEMA, defineScalarTag, load } from 'js-yaml';

const article = (slug) => readFileSync(new URL(`../content/blog/${slug}.mdx`, import.meta.url), 'utf8');
const yamlBlocks = (source) => [...source.matchAll(/```yaml\n([\s\S]*?)```/g)].map((match) => match[1]);

describe('published configuration examples', () => {
  it('keeps the standalone readiness probe port inside httpGet', () => {
    const block = yamlBlocks(article('zero-downtime-kubernetes-deployments'))
      .find((code) => code.startsWith('readinessProbe:'));
    const { readinessProbe } = load(block);
    expect(readinessProbe.httpGet).toEqual({ path: '/healthz', port: 8080 });
    expect(readinessProbe).not.toHaveProperty('port');
  });

  it('serializes the complete Sendblue body instead of interpolating JSON strings', () => {
    const block = yamlBlocks(article('two-way-imessage')).find((code) => code.includes('rest_command:'));
    const secret = defineScalarTag('!secret', { resolve: (value) => value, identify: () => false });
    const config = load(block, { schema: CORE_SCHEMA.withTags(secret) });
    const payload = config.rest_command.sendblue_send.payload;
    expect(payload).toContain('"content": content');
    expect(payload).toContain('"from_number": from_number');
    expect(payload).toContain('dict(body, media_url=media_url)');
    expect(payload.trim()).toMatch(/{{ body \| to_json }}$/);
    expect(payload).not.toContain('"{{ content }}"');
  });
});
