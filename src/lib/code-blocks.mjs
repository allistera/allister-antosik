/** @type {import('shiki').ShikiTransformer} */
export const codeBlockChrome = {
  name: 'code-block-chrome',
  root(root) {
    root.children = root.children.map((node) => {
      if (node.type !== 'element' || node.tagName !== 'pre') return node;

      return {
        type: 'element',
        tagName: 'div',
        properties: { className: ['code-block-wrap'] },
        children: [
          node,
          {
            type: 'element',
            tagName: 'button',
            properties: {
              type: 'button',
              className: ['copy-code-btn'],
              ariaLabel: 'Copy code',
              dataPagefindIgnore: true,
            },
            children: [{ type: 'text', value: 'Copy' }],
          },
        ],
      };
    });
  },
};
