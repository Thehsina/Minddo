// src/utils/renderMarkdown.jsx
// Lightweight, XSS-safe inline markdown renderer (pure React elements, no dangerouslySetInnerHTML).
// Converts **bold** -> <strong>, *italic* -> <em>, and strips any stray unmatched ** markers.

import React from "react";

export function renderInlineMarkdown(text = "") {
  const raw = String(text ?? "");
  if (!raw) return null;

  // Replace **bold** and *italic* segments with React elements
  const tokenRegex = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;
  const parts = raw.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    // Strip any accidental unmatched double-asterisks so users never see raw "**"
    return <React.Fragment key={idx}>{part.replace(/\*\*/g, "")}</React.Fragment>;
  });
}
