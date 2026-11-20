import React, { useState } from 'react';
import { Copy, Check, Terminal, FileCode, CheckCircle2 } from 'lucide-react';
import Prism from 'prismjs';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-markdown';

interface CodeBlockProps {
  language: string;
  code: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const cleanLang = language.toLowerCase().trim() || 'javascript';
  const grammar = Prism.languages[cleanLang] || Prism.languages.javascript;
  let highlightedHtml = '';
  try {
    highlightedHtml = Prism.highlight(code, grammar, cleanLang);
  } catch {
    highlightedHtml = code;
  }

  const isTerminal = ['bash', 'sh', 'shell', 'zsh', 'terminal', 'cmd', 'powershell'].includes(cleanLang);

  return (
    <div className="my-2.5 rounded-md border border-[#30363d] bg-[#0d1117] overflow-hidden shadow-sm">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#161b22] border-b border-[#21262d] text-[11px] font-mono text-[#8b949e]">
        <div className="flex items-center gap-1.5">
          {isTerminal ? (
            <Terminal className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <FileCode className="w-3.5 h-3.5 text-blue-400" />
          )}
          <span className="text-white font-medium uppercase text-[10px] tracking-wider">
            {cleanLang}
          </span>
        </div>

        <button
          onClick={handleCopy}
          className="flex items-center gap-1 hover:text-white px-2 py-0.5 rounded hover:bg-[#21262d] transition-colors"
          title="Copy code to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 text-[10px]">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span className="text-[10px]">Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code Content */}
      <pre className="p-3 text-xs overflow-x-auto font-mono text-[#e6edf3] leading-relaxed">
        <code
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          className={`language-${cleanLang}`}
        />
      </pre>
    </div>
  );
};

interface MarkdownMessageProps {
  content: string;
  isStreaming?: boolean;
}

export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ content, isStreaming }) => {
  // Parse code blocks with regex
  const parts: React.ReactNode[] = [];
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    const textBefore = content.substring(lastIndex, match.index);
    if (textBefore) {
      parts.push(renderFormattedText(textBefore, `text-${lastIndex}`));
    }

    const lang = match[1] || 'text';
    const code = match[2];
    parts.push(<CodeBlock key={`code-${match.index}`} language={lang} code={code} />);

    lastIndex = match.index + match[0].length;
  }

  const remainingText = content.substring(lastIndex);
  if (remainingText) {
    parts.push(renderFormattedText(remainingText, `text-end-${lastIndex}`));
  }

  return (
    <div className="markdown-content font-sans text-xs leading-relaxed text-[#c9d1d9] space-y-1">
      {parts}
      {isStreaming && (
        <span className="inline-block w-1.5 h-3.5 bg-blue-400 animate-pulse ml-0.5 align-middle" />
      )}
    </div>
  );
};

function renderFormattedText(text: string, keyPrefix: string): React.ReactNode {
  const lines = text.split('\n');

  return (
    <div key={keyPrefix} className="space-y-1">
      {lines.map((line, idx) => {
        const lineKey = `${keyPrefix}-l-${idx}`;

        // Header 1
        if (line.startsWith('# ')) {
          return (
            <h1 key={lineKey} className="text-sm font-bold text-white mt-2 mb-1 border-b border-[#21262d] pb-0.5">
              {formatInlineStyles(line.slice(2))}
            </h1>
          );
        }
        // Header 2
        if (line.startsWith('## ')) {
          return (
            <h2 key={lineKey} className="text-xs font-semibold text-white mt-2 mb-1">
              {formatInlineStyles(line.slice(3))}
            </h2>
          );
        }
        // Header 3
        if (line.startsWith('### ')) {
          return (
            <h3 key={lineKey} className="text-xs font-medium text-blue-300 mt-1.5 mb-0.5">
              {formatInlineStyles(line.slice(4))}
            </h3>
          );
        }
        // Bullet list
        if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
          return (
            <div key={lineKey} className="flex items-start gap-1.5 pl-2 my-0.5">
              <span className="text-blue-400 font-bold text-[10px] leading-tight mt-0.5">•</span>
              <span className="flex-1">{formatInlineStyles(line.slice(2))}</span>
            </div>
          );
        }
        // Blockquote
        if (line.startsWith('> ')) {
          return (
            <blockquote
              key={lineKey}
              className="border-l-2 border-indigo-500/80 bg-indigo-950/20 px-2 py-1 my-1 text-[#8b949e] italic text-[11px] rounded-r"
            >
              {formatInlineStyles(line.slice(2))}
            </blockquote>
          );
        }
        // Suppress raw recommendation tags since rendered via dedicated Action Card
        if (line.trim().startsWith('[RECOMMENDATION:') || line.trim() === '[/RECOMMENDATION]') {
          return null;
        }

        // Empty line
        if (!line.trim()) {
          return <div key={lineKey} className="h-1.5" />;
        }

        return (
          <p key={lineKey} className="my-0.5">
            {formatInlineStyles(line)}
          </p>
        );
      })}
    </div>
  );
}

function formatInlineStyles(text: string): React.ReactNode {
  // Match bold **text**, inline `code`, and file paths
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*.*?\*\*|`.*?`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${match.index}`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const codeVal = token.slice(1, -1);
      const isPath = codeVal.includes('/') || codeVal.includes('\\') || codeVal.includes('.');
      parts.push(
        <code
          key={`c-${match.index}`}
          className={`font-mono text-[11px] px-1 py-0.2 rounded border ${
            isPath
              ? 'bg-blue-950/60 text-blue-300 border-blue-800/60'
              : 'bg-[#0d1117] text-amber-200 border-[#30363d]'
          }`}
        >
          {codeVal}
        </code>
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts;
}
