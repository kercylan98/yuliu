import { Fragment, useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface ChatMarkdownProps {
  text: string;
}

type CellAlign = 'left' | 'center' | 'right';

type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'hr' }
  | { type: 'code'; lang: string; code: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'table'; headers: string[]; aligns: CellAlign[]; rows: string[][] }
  | { type: 'ul'; items: Array<{ indent: number; text: string }> }
  | { type: 'ol'; items: Array<{ indent: number; num: string; text: string }> }
  | { type: 'paragraph'; lines: string[] };

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  if (cells.length === 0) return false;
  return cells.every((c) => /^:?-{1,}:?$/.test(c.trim()));
}

function splitTableRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (s[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += s[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

function parseTableAligns(sepLine: string): CellAlign[] {
  return splitTableRow(sepLine).map((cell) => {
    const c = cell.trim();
    const left = c.startsWith(':');
    const right = c.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    return 'left';
  });
}

function parseMarkdownBlocks(raw: string): Block[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Fenced code block
    const fence = trimmed.match(/^```([\w-]*)\s*$/);
    if (fence) {
      const lang = fence[1] || '';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // 2. Horizontal rule
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // 3. ATX Heading (# .. ######)
    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      blocks.push({
        type: 'heading',
        level: heading[1].length,
        text: heading[2].replace(/\s+#+$/, '').trim(),
      });
      i++;
      continue;
    }

    // 4. GFM Table (header row + separator row + 0..N body rows)
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      const aligns = parseTableAligns(lines[i + 1]);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine || !rowLine.includes('|')) break;
        if (isTableSeparator(rowLine)) {
          i++;
          continue;
        }
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, aligns, rows });
      continue;
    }

    // 5. Blockquote
    if (trimmed.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', lines: qLines });
      continue;
    }

    // 6. Unordered list
    if (/^\s*[-*+•]\s+/.test(line)) {
      const items: Array<{ indent: number; text: string }> = [];
      while (i < lines.length && /^\s*[-*+•]\s+/.test(lines[i])) {
        const m = lines[i].match(/^(\s*)[-*+•]\s+(.*)$/);
        items.push({
          indent: Math.min(2, Math.floor((m?.[1].length ?? 0) / 2)),
          text: m?.[2] ?? lines[i].trim(),
        });
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // 7. Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: Array<{ indent: number; num: string; text: string }> = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        const m = lines[i].match(/^(\s*)(\d+[.)])\s+(.*)$/);
        items.push({
          indent: Math.min(2, Math.floor((m?.[1].length ?? 0) / 2)),
          num: m?.[2] ?? '1.',
          text: m?.[3] ?? lines[i].trim(),
        });
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // 8. Paragraph (consume until next blank line or structural block start)
    const pLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      const curTrim = cur.trim();
      if (!curTrim) break;
      if (
        pLines.length > 0 &&
        (/^```/.test(curTrim) ||
          /^(?:-{3,}|\*{3,}|_{3,})$/.test(curTrim) ||
          /^#{1,6}\s+/.test(curTrim) ||
          curTrim.startsWith('>') ||
          /^\s*[-*+•]\s+/.test(cur) ||
          /^\s*\d+[.)]\s+/.test(cur) ||
          (curTrim.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])))
      ) {
        break;
      }
      pLines.push(curTrim);
      i++;
    }
    blocks.push({ type: 'paragraph', lines: pLines });
  }

  return blocks;
}

const INLINE_TOKEN_RE =
  /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*\*[^*\n]+?\*\*\*|\*\*[^*\n]+?\*\*|__[^_\n]+?__|~~[^~\n]+?~~|`[^`\n]+?`|\*[^*\n]+?\*)/g;

function renderInline(text: string) {
  const parts = text.split(INLINE_TOKEN_RE);
  return parts.map((part, idx) => {
    if (!part) return null;

    // Safe HTTP/HTTPS link
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-teal-600 underline decoration-teal-500/40 underline-offset-2 hover:text-teal-700 dark:text-teal-400 dark:hover:text-teal-300"
        >
          {linkMatch[1]}
        </a>
      );
    }

    // Bold + Italic
    if (part.startsWith('***') && part.endsWith('***') && part.length > 6) {
      return (
        <strong key={idx} className="font-semibold italic text-zinc-950 dark:text-zinc-50">
          {part.slice(3, -3)}
        </strong>
      );
    }

    // Bold
    if (
      (part.startsWith('**') && part.endsWith('**') && part.length > 4) ||
      (part.startsWith('__') && part.endsWith('__') && part.length > 4)
    ) {
      return (
        <strong key={idx} className="font-semibold text-zinc-950 dark:text-zinc-50">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Strikethrough
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return (
        <del key={idx} className="text-zinc-400 line-through">
          {part.slice(2, -2)}
        </del>
      );
    }

    // Inline code
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md bg-zinc-200/75 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-900 dark:bg-zinc-800 dark:text-teal-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Italic
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-zinc-700 dark:text-zinc-300">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function CodeBlockView({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };
  return (
    <div className="my-2 overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-950 text-zinc-100 dark:border-zinc-800">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-3 py-1.5 text-[10px] text-zinc-400">
        <span className="font-mono uppercase">{lang || 'text'}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-zinc-800 hover:text-zinc-100"
        >
          {copied ? <Check className="h-3 w-3 text-teal-400" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed" data-no-i18n>
        {code}
      </pre>
    </div>
  );
}

const ALIGN_CLASS: Record<CellAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export function ChatMarkdown({ text }: ChatMarkdownProps) {
  const blocks = parseMarkdownBlocks(text);

  return (
    <div className="min-w-0 space-y-2.5 break-words text-[12.5px] leading-[1.68] text-zinc-700 dark:text-zinc-200">
      {blocks.map((block, idx) => {
        if (block.type === 'hr') {
          return <hr key={idx} className="my-2 border-zinc-200/80 dark:border-zinc-800" />;
        }

        if (block.type === 'heading') {
          const cls =
            block.level === 1
              ? 'border-b border-zinc-200/80 pb-1.5 pt-1 text-[15px] font-bold text-zinc-950 dark:border-zinc-800 dark:text-zinc-50'
              : block.level === 2
                ? 'border-b border-zinc-200/70 pb-1 pt-1.5 text-[14px] font-bold text-zinc-950 dark:border-zinc-800/80 dark:text-zinc-50'
                : 'pt-1 text-[13px] font-bold text-zinc-900 dark:text-zinc-100';
          return (
            <div key={idx} className={cls}>
              {renderInline(block.text)}
            </div>
          );
        }

        if (block.type === 'code') {
          return <CodeBlockView key={idx} lang={block.lang} code={block.code} />;
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="space-y-1 rounded-r-xl border-l-[3px] border-teal-500/75 bg-teal-50/45 px-3 py-2 text-xs text-zinc-700 dark:bg-teal-500/10 dark:text-zinc-300"
            >
              {block.lines.map((l, li) => (
                <p key={li}>{renderInline(l)}</p>
              ))}
            </blockquote>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="my-2 w-full overflow-x-auto rounded-xl border border-zinc-200/85 bg-white/80 dark:border-zinc-800 dark:bg-zinc-950/65"
            >
              <table className="w-full min-w-[360px] border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-zinc-200/85 bg-zinc-100/85 dark:border-zinc-800 dark:bg-zinc-900/90">
                    {block.headers.map((h, ci) => (
                      <th
                        key={ci}
                        className={`px-3 py-2 font-semibold whitespace-nowrap text-zinc-900 dark:text-zinc-100 ${
                          ALIGN_CLASS[block.aligns[ci] ?? 'left']
                        }`}
                      >
                        {renderInline(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {block.rows.map((row, ri) => (
                    <tr
                      key={ri}
                      className="transition-colors hover:bg-zinc-50/90 dark:hover:bg-zinc-900/50"
                    >
                      {block.headers.map((_, ci) => (
                        <td
                          key={ci}
                          className={`px-3 py-2 align-top text-zinc-700 dark:text-zinc-300 ${
                            ALIGN_CLASS[block.aligns[ci] ?? 'left']
                          }`}
                        >
                          {renderInline(row[ci] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="space-y-1.5">
              {block.items.map((item, ii) => {
                const taskMatch = item.text.match(/^\[([ xX])\]\s+(.+)$/);
                if (taskMatch) {
                  const checked = taskMatch[1].toLowerCase() === 'x';
                  return (
                    <li
                      key={ii}
                      style={{ paddingLeft: `${item.indent * 14}px` }}
                      className="flex items-start gap-2"
                    >
                      <span
                        className={`mt-[3px] inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${
                          checked
                            ? 'border-teal-500 bg-teal-500 text-white'
                            : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900'
                        }`}
                      >
                        {checked ? <Check className="h-2.5 w-2.5" /> : null}
                      </span>
                      <span className={`min-w-0 flex-1 ${checked ? 'text-zinc-500 line-through dark:text-zinc-400' : ''}`}>
                        {renderInline(taskMatch[2])}
                      </span>
                    </li>
                  );
                }
                return (
                  <li
                    key={ii}
                    style={{ paddingLeft: `${item.indent * 14}px` }}
                    className="flex items-start gap-2"
                  >
                    <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500 dark:bg-teal-400" />
                    <span className="min-w-0 flex-1">{renderInline(item.text)}</span>
                  </li>
                );
              })}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} className="space-y-1.5">
              {block.items.map((item, ii) => (
                <li
                  key={ii}
                  style={{ paddingLeft: `${item.indent * 14}px` }}
                  className="flex items-start gap-2"
                >
                  <span className="shrink-0 font-semibold text-teal-700 tabular-nums dark:text-teal-400">
                    {item.num}
                  </span>
                  <span className="min-w-0 flex-1">{renderInline(item.text)}</span>
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-wrap">
            {block.lines.map((line, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {renderInline(line)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
