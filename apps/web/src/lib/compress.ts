import {
  D,
  type Entry,
  type FullRunResponse,
  type Ledger,
  type PrePeriod,
  type Scenario,
} from '@yuliu/shared';

export interface ShareableLedgerBundle {
  v: 1;
  exportedAt: string;
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  scenarios: Scenario[];
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function compressBytes(input: Uint8Array, format: 'deflate-raw' | 'gzip'): Promise<Uint8Array> {
  if (typeof CompressionStream === 'undefined') {
    return input;
  }
  const copy = new Uint8Array(input.byteLength);
  copy.set(input);
  const stream = new Blob([copy]).stream().pipeThrough(new CompressionStream(format));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

async function decompressBytes(input: Uint8Array, format: 'deflate-raw' | 'gzip'): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    return input;
  }
  const copy = new Uint8Array(input.byteLength);
  copy.set(input);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream(format));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

/** Compress a ledger bundle into a compact `YL1:<base64url>` share code (deflate-raw) */
export async function encodeShareCode(bundle: ShareableLedgerBundle): Promise<string> {
  const json = JSON.stringify(bundle);
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream !== 'undefined') {
    try {
      const compressed = await compressBytes(raw, 'deflate-raw');
      return `YL1:${bytesToBase64Url(compressed)}`;
    } catch {
      // Fallback to uncompressed YL0 if deflate-raw is unsupported
    }
  }
  return `YL0:${bytesToBase64Url(raw)}`;
}

/** Decode a `YL1:` / `YL0:` share code or full share URL `#share=YL1:...` / `#readonly=YL1:...` */
export async function decodeShareCode(rawInput: string): Promise<ShareableLedgerBundle> {
  let text = rawInput.trim();
  const shareIdx = text.indexOf('#share=');
  const roIdx = text.indexOf('#readonly=');
  if (shareIdx >= 0) {
    text = decodeURIComponent(text.slice(shareIdx + 7).split('&')[0]);
  } else if (roIdx >= 0) {
    text = decodeURIComponent(text.slice(roIdx + 10).split('&')[0]);
  } else if (text.startsWith('share=')) {
    text = decodeURIComponent(text.slice(6).split('&')[0]);
  } else if (text.startsWith('readonly=')) {
    text = decodeURIComponent(text.slice(9).split('&')[0]);
  }

  let jsonText: string;
  if (text.startsWith('YL1:')) {
    const bytes = base64UrlToBytes(text.slice(4));
    const raw = await decompressBytes(bytes, 'deflate-raw');
    jsonText = new TextDecoder().decode(raw);
  } else if (text.startsWith('YL0:')) {
    const bytes = base64UrlToBytes(text.slice(4));
    jsonText = new TextDecoder().decode(bytes);
  } else if (text.startsWith('{')) {
    jsonText = text;
  } else {
    throw new Error('无法识别的分享码格式，请检查是否完整复制');
  }

  const parsed = JSON.parse(jsonText) as ShareableLedgerBundle;
  if (!parsed || !parsed.ledger || !parsed.prePeriod || !Array.isArray(parsed.entries)) {
    throw new Error('数据包结构不完整，无法导入');
  }
  return {
    v: 1,
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    ledger: parsed.ledger,
    prePeriod: parsed.prePeriod,
    entries: parsed.entries,
    scenarios: Array.isArray(parsed.scenarios) ? parsed.scenarios : [],
  };
}

/** Export a Gzip-compressed `.yuliu` file for archival or sending to an analyst */
export async function exportCompressedFile(bundle: ShareableLedgerBundle): Promise<{
  blob: Blob;
  filename: string;
  rawBytes: number;
  compressedBytes: number;
}> {
  const json = JSON.stringify(bundle);
  const raw = new TextEncoder().encode(json);
  const compressed = await compressBytes(raw, 'gzip');
  const blob = new Blob([new Uint8Array(compressed)], { type: 'application/octet-stream' });
  const safeName = bundle.ledger.name.replace(/[\\/:*?"<>|]/g, '_').slice(0, 32) || '账本';
  const dateTag = new Date().toISOString().slice(0, 10);
  return {
    blob,
    filename: `预流_${safeName}_${dateTag}.yuliu`,
    rawBytes: raw.length,
    compressedBytes: compressed.length,
  };
}

/** Import from a `.yuliu` (gzip) or `.json` file */
export async function importCompressedFile(file: File): Promise<ShareableLedgerBundle> {
  const buf = new Uint8Array(await file.arrayBuffer());
  // Detect Gzip magic bytes 0x1F 0x8B
  let text: string;
  if (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
    const raw = await decompressBytes(buf, 'gzip');
    text = new TextDecoder().decode(raw);
  } else {
    text = new TextDecoder().decode(buf);
  }
  return decodeShareCode(text);
}

/** Build a shareable URL containing the compressed bundle in the URL hash */
export async function buildShareUrl(bundle: ShareableLedgerBundle): Promise<{
  url: string;
  code: string;
  bytes: number;
}> {
  const code = await encodeShareCode(bundle);
  const base = `${window.location.origin}${window.location.pathname}`;
  const url = `${base}#share=${encodeURIComponent(code)}`;
  return { url, code, bytes: code.length };
}

/** Build a strict read-only share URL (`#readonly=YL1:...`) with zero edit controls */
export async function buildReadOnlyShareUrl(bundle: ShareableLedgerBundle): Promise<{
  url: string;
  code: string;
  bytes: number;
}> {
  const code = await encodeShareCode(bundle);
  const base = `${window.location.origin}${window.location.pathname}`;
  const url = `${base}#readonly=${encodeURIComponent(code)}`;
  return { url, code, bytes: code.length };
}

/** Client-side UTF-8 BOM CSV spreadsheet export (opens directly in Excel/Numbers, zero server needed) */
export function downloadMonthlyCsv(ledger: Ledger, runData: FullRunResponse, scenarioName?: string) {
  const { columns, monthlyViews } = runData;
  const ownInCols = columns.filter((c) => c.group === 'own_inflow');
  const finInCols = columns.filter((c) => c.group === 'financing_inflow');
  const outCols = columns.filter((c) => c.group === 'outflow');

  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const num = (v: string | undefined) => D(v ?? '0').toDecimalPlaces(2).toFixed(2);

  const header = [
    '期次',
    '日期区间',
    '期初余额',
    ...ownInCols.map((c) => c.label),
    ...finInCols.map((c) => `${c.label}(融资)`),
    '进账合计',
    ...outCols.map((c) => c.label),
    '开支合计',
    '月末余额',
    '可花余额',
    '融资欠款',
  ];

  const rows = monthlyViews.map((mv) => [
    mv.label,
    `${mv.startDate} ~ ${mv.endDate}`,
    num(mv.openingBalance),
    ...ownInCols.map((c) => num(mv.inflowByColumn[c.key])),
    ...finInCols.map((c) => num(mv.inflowByColumn[c.key])),
    num(mv.totalInflow),
    ...outCols.map((c) => num(mv.outflowByColumn[c.key])),
    num(mv.totalOutflow),
    num(mv.closingBalance),
    num(mv.availableBuffer),
    num(mv.endingFinancingDebt),
  ]);

  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const safeName = ledger.name.replace(/[\\/:*?"<>|]/g, '_');
  a.download = `预流明细_${safeName}${scenarioName ? `_${scenarioName}` : ''}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
