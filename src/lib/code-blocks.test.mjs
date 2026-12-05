import { describe, expect, it } from 'vitest';
import { codeToHtml } from 'shiki';
import { codeBlockChrome } from './code-blocks.mjs';

describe('build-time code block controls', () => {
  it('wraps highlighted code and adds one accessible, non-indexed copy button', async () => {
    const html = await codeToHtml('const value = "<script>";', {
      lang: 'typescript',
      theme: 'github-dark-dimmed',
      transformers: [codeBlockChrome],
    });

    expect(html).toMatch(/^<div class="code-block-wrap"><pre/);
    expect(html).toContain('<code>');
    expect(html).toContain('&#x3C;script>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Copy code"');
    expect(html).toContain('data-pagefind-ignore');
    expect(html.match(/class="copy-code-btn"/g)).toHaveLength(1);
    expect(html).toMatch(/>Copy<\/button><\/div>$/);
  });

  it('does not wrap non-block nodes', () => {
    const text = { type: 'text', value: 'inline text' };
    const root = { type: 'root', children: [text] };
    codeBlockChrome.root(root);
    expect(root.children).toEqual([text]);
  });
});
