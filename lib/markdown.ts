// Stripe's field/parameter descriptions use a tiny markdown subset:
// `[text](url)` links and `` `code` `` spans, rather than the full HTML
// used in operation-level descriptions. This converts that subset to safe
// HTML for rendering with dangerouslySetInnerHTML.
export function renderInlineMarkdown(text: string): string {
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escaped
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
    );
}
