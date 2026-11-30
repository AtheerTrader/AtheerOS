import React, { useEffect, useState } from 'react';
import mermaid from 'mermaid';
import { Download, FileText } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface DocsRepositoryViewProps {
  token: string;
  darkMode: boolean;
}

interface DocTreeItem {
  path: string;
  name: string;
  section: string;
  sizeBytes: number;
}

const MermaidDiagram: React.FC<{ code: string; id: string; darkMode: boolean }> = ({
  code,
  id,
  darkMode,
}) => {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    mermaid.initialize({
      startOnLoad: false,
      theme: darkMode ? 'dark' : 'default',
      securityLevel: 'strict',
    });
    mermaid
      .render(`mmd-${id}-${Date.now()}`, code)
      .then((res) => {
        if (!active || !containerRef.current) return;
        const parser = new DOMParser();
        const svgDoc = parser.parseFromString(res.svg, 'image/svg+xml');
        const svgEl = svgDoc.documentElement;
        containerRef.current.replaceChildren(document.importNode(svgEl, true));
      })
      .catch((e) => {
        if (active) setErr(e instanceof Error ? e.message : 'Diagram render error');
      });
    return () => {
      active = false;
    };
  }, [code, id, darkMode]);

  if (err) {
    return (
      <pre className="p-3 text-xs font-mono bg-slate-950 text-slate-300 rounded-lg overflow-x-auto">
        {code}
      </pre>
    );
  }

  return (
    <div
      ref={containerRef}
      className="my-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-x-auto"
    />
  );
};

export const DocsRepositoryView: React.FC<DocsRepositoryViewProps> = ({
  token,
  darkMode,
}) => {
  const [files, setFiles] = useState<DocTreeItem[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('MASTER-INDEX.md');
  const [content, setContent] = useState<string>('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    apiFetch<{ files: DocTreeItem[] }>('/api/v1/docs/tree', token)
      .then((res) => {
        setFiles(res.files);
        if (res.files.length > 0 && !res.files.some((f) => f.path === selectedPath)) {
          setSelectedPath(res.files[0].path);
        }
      })
      .catch(() => undefined);
  }, [token]);

  useEffect(() => {
    if (!selectedPath) return;
    apiFetch<{ content: string }>(
      `/api/v1/docs/file?path=${encodeURIComponent(selectedPath)}`,
      token
    )
      .then((res) => setContent(res.content))
      .catch(() => setContent('Unable to load document.'));
  }, [selectedPath, token]);

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      const res = await fetch('/api/v1/docs/download-zip', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ATHEER-ENGINEERING-DOCUMENTATION.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  // Split markdown into prose segments and ```mermaid blocks safely
  const renderMarkdownContent = (raw: string) => {
    const blocks: Array<{ type: 'text' | 'mermaid'; content: string }> = [];
    const regex = /```mermaid\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(raw)) !== null) {
      if (match.index > lastIndex) {
        blocks.push({ type: 'text', content: raw.slice(lastIndex, match.index) });
      }
      blocks.push({ type: 'mermaid', content: match[1].trim() });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < raw.length) {
      blocks.push({ type: 'text', content: raw.slice(lastIndex) });
    }

    return blocks.map((b, idx) =>
      b.type === 'mermaid' ? (
        <MermaidDiagram key={idx} id={`doc-${idx}`} code={b.content} darkMode={darkMode} />
      ) : (
        <pre
          key={idx}
          className="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300"
        >
          {b.content}
        </pre>
      )
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Engineering Baseline Docs
            </h2>
            <p className="text-[11px] text-slate-500">
              {files.length} controlled specifications (Stages 1–3)
            </p>
          </div>
          <button
            onClick={handleDownloadZip}
            disabled={downloading}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Packing...' : 'ZIP'}
          </button>
        </div>

        <div className="space-y-1 max-h-[600px] overflow-y-auto">
          {files.map((f) => (
            <button
              key={f.path}
              onClick={() => setSelectedPath(f.path)}
              className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors ${
                selectedPath === f.path
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <div className="truncate">
                <div className="truncate">{f.name}</div>
                <div className="text-[10px] text-slate-400 truncate">{f.section}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 min-h-[540px]">
        <div className="pb-3 mb-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            ATHEER-ENGINEERING-DOCUMENTATION/{selectedPath}
          </span>
        </div>
        <div className="space-y-2">{renderMarkdownContent(content)}</div>
      </div>
    </div>
  );
};
