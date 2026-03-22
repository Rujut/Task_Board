import React from 'react';

/**
 * Renders a comment string into React elements with basic rich-text support:
 *   **bold**, *italic*, `code`, @mention
 *
 * No external libraries — built with a simple token parser.
 */
export function renderRichText(content: string): React.ReactNode[] {
  // Split on the patterns we care about, keeping the delimiters
  const tokens = content.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|@\w+)/g);

  return tokens.map((token, i) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return React.createElement('strong', { key: i }, token.slice(2, -2));
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return React.createElement('em', { key: i }, token.slice(1, -1));
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return React.createElement('code', {
        key: i,
        style: { background: '#f4f5f7', padding: '1px 4px', borderRadius: '3px', fontSize: '12px', fontFamily: 'monospace' }
      }, token.slice(1, -1));
    }
    if (token.startsWith('@')) {
      return React.createElement('span', {
        key: i,
        style: { color: '#0052cc', fontWeight: 600, cursor: 'default' }
      }, token);
    }
    return token;   // plain text
  });
}