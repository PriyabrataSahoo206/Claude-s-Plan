import React from "react";

interface MarkdownTextProps {
  text: string;
}

export default function MarkdownText({ text }: MarkdownTextProps) {
  // Simple regex-based line-by-line renderer
  const lines = text.split("\n");

  return (
    <div className="space-y-2 text-sm text-slate-300 antialiased leading-relaxed">
      {lines.map((line, idx) => {
        let trimmed = line.trim();

        // Check for Headers
        if (trimmed.startsWith("###")) {
          return (
            <h3 key={idx} className="text-sm font-semibold text-white tracking-wide mt-3 mb-1">
              {parseInlineFormatting(trimmed.substring(3).trim())}
            </h3>
          );
        }
        if (trimmed.startsWith("####")) {
          return (
            <h4 key={idx} className="text-xs font-bold text-slate-200 uppercase tracking-widest mt-2">
              {parseInlineFormatting(trimmed.substring(4).trim())}
            </h4>
          );
        }
        if (trimmed.startsWith("##")) {
          return (
            <h2 key={idx} className="text-base font-bold text-white tracking-tight mt-4 border-b border-slate-900 pb-1">
              {parseInlineFormatting(trimmed.substring(2).trim())}
            </h2>
          );
        }

        // Check for Bullet points
        if (trimmed.startsWith("-") || trimmed.startsWith("*")) {
          const listContent = trimmed.substring(1).trim();
          return (
            <ul key={idx} className="list-disc list-inside pl-4 text-slate-300 text-xs">
              <li>{parseInlineFormatting(listContent)}</li>
            </ul>
          );
        }

        // Number lists
        if (/^\d+\./.test(trimmed)) {
          const match = trimmed.match(/^(\d+)\.(.*)/);
          const num = match ? match[1] : "1";
          const listContent = match ? match[2].trim() : trimmed;
          return (
            <ol key={idx} className="list-decimal list-inside pl-4 text-slate-300 text-xs">
              <li value={Number(num)}>{parseInlineFormatting(listContent)}</li>
            </ol>
          );
        }

        // Horizontal Rule
        if (trimmed === "---") {
          return <hr key={idx} className="border-t border-slate-900 my-3" />;
        }

        // Empty line
        if (trimmed === "") {
          return <div key={idx} className="h-1" />;
        }

        // Normal paragraph
        return (
          <p key={idx} className="text-xs text-slate-300">
            {parseInlineFormatting(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

// Support simple bolding **text** and monospace tags `code` inside blocks
function parseInlineFormatting(str: string): React.ReactNode[] {
  // Regex to split **bold** or `code` pattern
  const parts = str.split(/(\*\*.*?\*\*|`.*?`)/g);

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-indigo-300">
          {part.substring(2, part.length - 2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={index} className="font-mono bg-slate-900 border border-slate-800 text-cyan-400 px-1 py-0.5 text-[10px] rounded">
          {part.substring(1, part.length - 1)}
        </code>
      );
    }
    return part;
  });
}
