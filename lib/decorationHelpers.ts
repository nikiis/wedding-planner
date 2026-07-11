import type { ReactNode } from "react";
import { createElement, Fragment } from "react";

function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inlineToNodes(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let part = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(escapeText(text.slice(lastIndex, match.index)));
    }
    const token = match[0];
    const key = `${keyPrefix}-${part++}`;
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(createElement("strong", { key }, escapeText(token.slice(2, -2))));
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(createElement("em", { key }, escapeText(token.slice(1, -1))));
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        createElement(
          "code",
          { key, className: "rounded bg-stone-100 px-1 text-[0.9em]" },
          escapeText(token.slice(1, -1)),
        ),
      );
    } else {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const href = linkMatch[2];
        const safeHref =
          href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:")
            ? href
            : "#";
        nodes.push(
          createElement(
            "a",
            {
              key,
              href: safeHref,
              className: "text-rose-700 underline",
              target: "_blank",
              rel: "noreferrer",
            },
            escapeText(linkMatch[1]),
          ),
        );
      } else {
        nodes.push(escapeText(token));
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(escapeText(text.slice(lastIndex)));
  }

  return nodes.length > 0 ? nodes : [""];
}

/** Lightweight markdown → React for decoration notes (headings, lists, inline). */
export function renderSimpleMarkdown(markdown: string): ReactNode {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let listItems: ReactNode[] = [];
  let listKey = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push(
      createElement(
        "ul",
        { key: `ul-${listKey++}`, className: "my-2 list-disc space-y-1 pl-5 text-stone-700" },
        ...listItems,
      ),
    );
    listItems = [];
  };

  lines.forEach((line, index) => {
    const key = `line-${index}`;
    const unordered = line.match(/^[-*]\s+(.*)$/);
    if (unordered) {
      listItems.push(createElement("li", { key }, ...inlineToNodes(unordered[1], key)));
      return;
    }

    flushList();

    if (!line.trim()) {
      blocks.push(createElement("div", { key, className: "h-2" }));
      return;
    }

    const h2 = line.match(/^##\s+(.*)$/);
    if (h2) {
      blocks.push(
        createElement(
          "h3",
          { key, className: "mt-3 text-base font-semibold text-stone-900" },
          ...inlineToNodes(h2[1], key),
        ),
      );
      return;
    }

    const h1 = line.match(/^#\s+(.*)$/);
    if (h1) {
      blocks.push(
        createElement(
          "h2",
          { key, className: "mt-3 text-lg font-semibold text-stone-900" },
          ...inlineToNodes(h1[1], key),
        ),
      );
      return;
    }

    blocks.push(
      createElement("p", { key, className: "my-1 text-stone-700" }, ...inlineToNodes(line, key)),
    );
  });

  flushList();

  if (blocks.length === 0) {
    return createElement("p", { className: "text-sm text-stone-400" }, "No notes yet.");
  }

  return createElement(Fragment, null, ...blocks);
}

const MAX_IMAGE_DIMENSION = 1280;
const JPEG_QUALITY = 0.78;
const MAX_DATA_URL_CHARS = 1_200_000; // ~900KB

/** Compress an image file to a JPEG data URL suitable for IndexedDB / backups. */
export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file.");
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Could not process image.");
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  if (dataUrl.length > MAX_DATA_URL_CHARS) {
    throw new Error("Image is too large even after compression. Try a smaller photo.");
  }
  return dataUrl;
}
