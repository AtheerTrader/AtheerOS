import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const DOCS_ROOT = path.resolve(process.cwd(), 'ATHEER-ENGINEERING-DOCUMENTATION');

export interface DocTreeItem {
  path: string;
  name: string;
  section: string;
  sizeBytes: number;
}

export function listDocumentationFiles(): DocTreeItem[] {
  if (!fs.existsSync(DOCS_ROOT)) return [];
  const items: DocTreeItem[] = [];

  function walk(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        const rel = path.relative(DOCS_ROOT, fullPath).replace(/\\/g, '/');
        const parts = rel.split('/');
        const section = parts.length > 1 ? parts[0] : 'ROOT';
        const stat = fs.statSync(fullPath);
        items.push({
          path: rel,
          name: entry.name,
          section,
          sizeBytes: stat.size,
        });
      }
    }
  }

  walk(DOCS_ROOT);
  return items.sort((a, b) => a.path.localeCompare(b.path));
}

export function readDocumentationFile(relPath: string): string {
  const resolved = path.resolve(DOCS_ROOT, relPath);
  if (!resolved.startsWith(DOCS_ROOT + path.sep) && resolved !== DOCS_ROOT) {
    throw new Error('Invalid documentation path.');
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    throw new Error('Documentation file not found.');
  }
  return fs.readFileSync(resolved, 'utf8');
}

export async function buildDocumentationZip(): Promise<Buffer> {
  const zip = new JSZip();
  const files = listDocumentationFiles();
  for (const item of files) {
    const content = readDocumentationFile(item.path);
    zip.file(`ATHEER-ENGINEERING-DOCUMENTATION/${item.path}`, content);
  }
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
