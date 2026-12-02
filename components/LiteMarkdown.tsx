'use client';

import { Fragment } from 'react';
import {
  parseMarkdownBlocks,
  type InlineNode,
} from '@/lib/lite-markdown';

function renderInline(nodes: InlineNode[], keyPrefix: string) {
  return nodes.map((node, idx) => {
    const k = `${keyPrefix}-${idx}`;
    switch (node.type) {
      case 'bold':
        return <strong key={k}>{node.text}</strong>;
      case 'italic':
        return <em key={k}>{node.text}</em>;
      case 'code':
        return <code key={k}>{node.text}</code>;
      case 'link':
        return (
          <a
            key={k}
            href={node.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-400 underline underline-offset-2 hover:text-sky-300"
          >
            {node.text}
          </a>
        );
      default:
        return <Fragment key={k}>{node.text}</Fragment>;
    }
  });
}

export function LiteMarkdown({ content }: { content: string }) {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="magpie-markdown">
      {blocks.map((block, idx) => {
        const key = `b-${idx}`;
        switch (block.type) {
          case 'heading':
            if (block.level === 1) {
              return <h1 key={key}>{renderInline(block.children, key)}</h1>;
            }
            if (block.level === 2) {
              return <h2 key={key}>{renderInline(block.children, key)}</h2>;
            }
            return <h3 key={key}>{renderInline(block.children, key)}</h3>;

          case 'paragraph':
            return (
              <p key={key} className="whitespace-pre-line">
                {renderInline(block.children, key)}
              </p>
            );

          case 'code':
            return (
              <pre key={key}>
                <code>{block.content}</code>
              </pre>
            );

          case 'blockquote':
            return (
              <blockquote key={key}>
                {renderInline(block.children, key)}
              </blockquote>
            );

          case 'list':
            if (block.ordered) {
              return (
                <ol key={key}>
                  {block.items.map((item, j) => (
                    <li key={`${key}-li-${j}`}>
                      {renderInline(item, `${key}-li-${j}`)}
                    </li>
                  ))}
                </ol>
              );
            }
            return (
              <ul key={key}>
                {block.items.map((item, j) => (
                  <li key={`${key}-li-${j}`}>
                    {renderInline(item, `${key}-li-${j}`)}
                  </li>
                ))}
              </ul>
            );

          case 'table':
            return (
              <table key={key}>
                <thead>
                  <tr>
                    {block.headers.map((head, j) => (
                      <th key={`${key}-th-${j}`}>
                        {renderInline(head, `${key}-th-${j}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, r) => (
                    <tr key={`${key}-tr-${r}`}>
                      {row.map((cell, c) => (
                        <td key={`${key}-td-${r}-${c}`}>
                          {renderInline(cell, `${key}-td-${r}-${c}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            );
        }
      })}
    </div>
  );
}
