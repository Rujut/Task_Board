import React from 'react';

/*
 * Rendering basic rich-text markup into React nodes.
 * Supported syntax:
 *   Inline:
 *     **bold**          → <strong>
 *     *italic*          → <em>
 *     `code`            → <code>
 *     @mention          → <span> (highlighted)
 *     [label](url)      → <a> (hyperlink, opens in new tab)
 *   Block (line-level):
 *     - item            → <ul><li> (consecutive lines are grouped)
 */
// Order matters: [label](url) must come before *italic* so the brackets
// aren't accidentally consumed, and ** must come before *.

const INLINE_RE =
  /(\[([^\]]+)\]\(([^)]+)\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|@\w+)/g;

function parseInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  INLINE_RE.lastIndex = 0;

  while ((match = INLINE_RE.exec(text)) !== null) {
    const [full] = match;
    const start = match.index;
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }

    const key = `${keyPrefix}-${start}`;

    if (full.startsWith('[')) {
      const label = match[2];
      const rawHref = match[3];
      const href = /^https?:\/\//i.test(rawHref) ? rawHref : `https://${rawHref}`;
      nodes.push(
        React.createElement(
          'a',
          {
            key,
            href,
            target: '_blank',
            rel: 'noopener noreferrer',
            style: {
              color: '#0052cc',
              textDecoration: 'underline',
              cursor: 'pointer',
            },
          },
          label
        )
      );
    } else if (full.startsWith('**')) {
      nodes.push(
        React.createElement('strong', { key }, full.slice(2, -2))
      );
    } else if (full.startsWith('*')) {
      nodes.push(
        React.createElement('em', { key }, full.slice(1, -1))
      );
    } else if (full.startsWith('`')) {
      nodes.push(
        React.createElement(
          'code',
          {
            key,
            style: {
              background: '#f4f5f7',
              padding: '1px 4px',
              borderRadius: '3px',
              fontSize: '12px',
              fontFamily: 'monospace',
            },
          },
          full.slice(1, -1)
        )
      );
    } else if (full.startsWith('@')) {
      nodes.push(
        React.createElement(
          'span',
          {
            key,
            style: { color: '#0052cc', fontWeight: 600, cursor: 'default' },
          },
          full
        )
      );
    }

    lastIndex = start + full.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

type Segment =
  | { kind: 'paragraph'; text: string; index: number }
  | { kind: 'bullet-group'; items: string[]; index: number };

function segmentLines(content: string): Segment[] {
  const lines = content.split('\n');
  const segments: Segment[] = [];
  let bulletBuffer: string[] = [];
  let globalIndex = 0;

  const flushBullets = () => {
    if (bulletBuffer.length > 0) {
      segments.push({ kind: 'bullet-group', items: [...bulletBuffer], index: globalIndex++ });
      bulletBuffer = [];
    }
  };

  for (const line of lines) {
    const bulletMatch = /^[-*]\s+(.*)$/.exec(line);
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1]);
    } else {
      flushBullets();
      if (line.trim() !== '') {
        segments.push({ kind: 'paragraph', text: line, index: globalIndex++ });
      } else if (segments.length > 0) {
        segments.push({ kind: 'paragraph', text: '', index: globalIndex++ });
      }
    }
  }

  flushBullets();
  return segments;
}

export function renderRichText(content: string): React.ReactNode[] {
  const segments = segmentLines(content);
  const nodes: React.ReactNode[] = [];

  for (const seg of segments) {
    if (seg.kind === 'bullet-group') {
      const listItems = seg.items.map((item, i) =>
        React.createElement(
          'li',
          { key: i },
          parseInline(item, `${seg.index}-li${i}`)
        )
      );
      nodes.push(
        React.createElement(
          'ul',
          {
            key: `ul-${seg.index}`,
            style: {
              margin: '4px 0',
              paddingLeft: '20px',
              listStyleType: 'disc',
            },
          },
          ...listItems
        )
      );
    } else if (seg.text === '') {
      nodes.push(React.createElement('br', { key: `br-${seg.index}` }));
    } else {
      nodes.push(
        React.createElement(
          'span',
          {
            key: `p-${seg.index}`,
            style: { display: 'block' },
          },
          ...parseInline(seg.text, `${seg.index}`)
        )
      );
    }
  }

  return nodes;
}