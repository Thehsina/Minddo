// src/utils/renderMarkdown.jsx
// Unified, XSS-safe markdown renderer (pure React elements, no dangerouslySetInnerHTML).
// Used identically across Sam AI and Notes (card + View modal, real + demo).
// Supports:
//   - Fenced code blocks (```lang ... ```) -> <pre><code>
//   - # / ## / ### headings -> bold block line (no raw #)
//   - **bold** -> <strong>
//   - *italic* -> <em>
//   - ~~strike~~ -> <span className="line-through opacity-75">
//   - - [ ] / - [x] checklists -> visual checkbox + strikethrough on done (no literal [ ] / [x])
//   - - / * bullet lists -> clean bullet rows
//   - 1. numbered lists
//   - `inline code` -> styled <code> pill (no raw backticks)
//   - [label](https://...) -> safe external link
//   - Bare URLs (https://... / http://...) -> clickable safe external link

import React from "react";

const SAFE_URL_REGEX = /^(https?:\/\/|mailto:)/i;

export function stripMarkdownMarkers(text = "") {
  return String(text ?? "")
    .replace(/```[a-zA-Z0-9_-]*\n?([\s\S]*?)```/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^-\s+\[[xX]\]\s+/gm, "✓ ")
    .replace(/^-\s+\[\s\]\s+/gm, "○ ")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/~~([^~\n]+)~~/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/~~/g, "")
    .replace(/`/g, "");
}

function renderBareUrls(segment = "", keyPrefix = "u") {
  const urlRegex = /(https?:\/\/[^\s<>"')]+)/g;
  const parts = String(segment ?? "").split(urlRegex);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (/^https?:\/\//i.test(part)) {
      const trailingMatch = part.match(/([.,;!?]+)$/);
      const trailing = trailingMatch ? trailingMatch[1] : "";
      const cleanUrl = trailing ? part.slice(0, -trailing.length) : part;
      return (
        <React.Fragment key={key}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="underline decoration-[#703ceb]/60 text-[#703ceb] dark:text-[#c5aefa] hover:text-[#5f2fd0] font-medium break-all"
          >
            {cleanUrl}
          </a>
          {trailing}
        </React.Fragment>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function renderInlineTokens(line = "", keyPrefix = "l") {
  const tokenRegex = /(\[[^\]\n]+\]\([^)\s]+\)|`[^`\n]+`|\*\*[^*\n]+\*\*|~~[^~\n]+~~|\*[^*\n]+\*)/g;
  const parts = String(line ?? "").split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;

    // [label](url)
    const linkMatch = part.match(/^\[([^\]\n]+)\]\(([^)\s]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const url = linkMatch[2];
      if (SAFE_URL_REGEX.test(url)) {
        return (
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="underline decoration-[#703ceb]/60 text-[#703ceb] dark:text-[#c5aefa] hover:text-[#5f2fd0] font-semibold"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={key}>{label}</React.Fragment>;
    }

    // `inline code`
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded-md bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[0.9em] text-slate-900 dark:text-slate-100"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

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

    // Strip any stray unmatched markdown markers and linkify bare URLs
    const cleaned = part.replace(/\*\*/g, "").replace(/~~/g, "").replace(/`/g, "");
    return renderBareUrls(cleaned, key);
  });
}

function renderTextBlock(block = "", blockIdx = 0) {
  const lines = String(block ?? "").split(/\r?\n/);

  return lines.map((line, lineIdx) => {
    const key = `sam-b${blockIdx}-l${lineIdx}`;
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

    // Checklists (- [ ] / - [x])
    const checkMatch = trimmed.match(/^(?:[-*]\s+)?\[( |x|X)\]\s+(.+)$/);
    if (checkMatch) {
      const checked = checkMatch[1].toLowerCase() === "x";
      return (
        <div key={key} className="flex items-start gap-2 pl-0.5">
          <span
            aria-label={checked ? "checked" : "unchecked"}
            className={`mt-[2px] inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border text-[9px] font-bold leading-none ${
              checked
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-400 dark:border-slate-500 bg-white dark:bg-transparent"
            }`}
          >
            {checked ? "✓" : ""}
          </span>
          <span className={`min-w-0 flex-1 ${checked ? "line-through opacity-70" : ""}`}>
            {renderInlineTokens(checkMatch[2], key)}
          </span>
        </div>
      );
    }

    // Bullet lists (- item, * item, • item)
    const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (bulletMatch) {
      return (
        <div key={key} className="flex items-start gap-1.5 pl-1">
          <span className="mt-[1px] shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true">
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

export function renderSamText(text = "") {
  const raw = String(text ?? "");
  if (!raw) return null;

  // Split out fenced code blocks first so content inside ```...``` is preserved verbatim
  const fenceRegex = /(```[a-zA-Z0-9_-]*\r?\n[\s\S]*?```)/g;
  const blocks = raw.split(fenceRegex);

  return blocks.map((block, idx) => {
    const key = `sam-block-${idx}`;
    const fenceMatch = block.match(/^```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```$/);
    if (fenceMatch) {
      const code = fenceMatch[2].replace(/\r?\n$/, "");
      return (
        <pre
          key={key}
          className="my-1.5 overflow-x-auto rounded-xl bg-slate-900 text-slate-100 p-2.5 text-[11px] font-mono leading-relaxed border border-slate-700/80"
        >
          <code>{code}</code>
        </pre>
      );
    }
    return <React.Fragment key={key}>{renderTextBlock(block, idx)}</React.Fragment>;
  });
}

// Backwards-compatible alias
export const renderInlineMarkdown = renderSamText;
