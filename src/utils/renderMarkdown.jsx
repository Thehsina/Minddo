// src/utils/renderMarkdown.jsx
// Unified, XSS-safe Sam assistant text renderer (pure React elements, no dangerouslySetInnerHTML).
// Supports:
//   - **bold** -> <strong>
//   - *italic* -> <em>
//   - ~~strike~~ -> <span className="line-through opacity-75">
//   - # / ## / ### headings -> bold block line (no raw #)
//   - - / * bullet lists -> clean bullet rows
//   - Numbered lists (1. ...)
// Strips any stray unmatched **, ~~, or markdown heading prefixes so raw markers never show.

import React from "react";

export function stripMarkdownMarkers(text = "") {
  return String(text ?? "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/~~([^~\n]+)~~/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/~~/g, "");
}

function renderInlineTokens(line = "", keyPrefix = "l") {
  const tokenRegex = /(\*\*[^*\n]+\*\*|~~[^~\n]+~~|\*[^*\n]+\*)/g;
  const parts = String(line ?? "").split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("~~") && part.endsWith("~~") && part.length > 4) {
      return (
        <span key={key} className="line-through opacity-75">
          {part.slice(2, -2)}
        </span>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    // Strip any stray unmatched markdown markers
    const cleaned = part.replace(/\*\*/g, "").replace(/~~/g, "");
    return <React.Fragment key={key}>{cleaned}</React.Fragment>;
  });
}

export function renderSamText(text = "") {
  const raw = String(text ?? "");
  if (!raw) return null;

  const lines = raw.split(/\r?\n/);

  return lines.map((line, lineIdx) => {
    const key = `sam-line-${lineIdx}`;
    const trimmed = line.trim();

    if (!trimmed) {
      return <div key={key} className="h-2" aria-hidden="true" />;
    }

    // Markdown headings (#, ##, ### ...)
    const headingMatch = trimmed.match(/^#{1,6}\s+(.+)$/);
    if (headingMatch) {
      return (
        <div key={key} className="font-bold text-slate-900 dark:text-white leading-snug">
          {renderInlineTokens(headingMatch[1], key)}
        </div>
      );
    }

    // Bullet lists (- item, * item, • item)
    const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (bulletMatch) {
      return (
        <div key={key} className="flex items-start gap-1.5 pl-1">
          <span className="mt-[2px] shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true">
            •
          </span>
          <span className="min-w-0 flex-1">{renderInlineTokens(bulletMatch[1], key)}</span>
        </div>
      );
    }

    // Numbered lists (1. item)
    const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (numMatch) {
      return (
        <div key={key} className="flex items-start gap-1.5 pl-1">
          <span className="shrink-0 font-semibold text-slate-600 dark:text-slate-300">{numMatch[1]}.</span>
          <span className="min-w-0 flex-1">{renderInlineTokens(numMatch[2], key)}</span>
        </div>
      );
    }

    return (
      <div key={key} className="leading-relaxed">
        {renderInlineTokens(line, key)}
      </div>
    );
  });
}

// Backwards-compatible alias
export const renderInlineMarkdown = renderSamText;
