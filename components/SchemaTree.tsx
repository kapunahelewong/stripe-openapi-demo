import type { SchemaNode } from "@/lib/spec";
import { renderInlineMarkdown } from "@/lib/markdown";

function typeLabel(node: SchemaNode): string {
  switch (node.kind) {
    case "object":
      return node.refName ?? "object";
    case "array":
      return `array<${typeLabel(node.items)}>`;
    case "union":
      return node.variants.map(typeLabel).join(node.unionType === "anyOf" ? " | " : " | ");
    case "ref-limit":
      return node.refName;
    case "primitive":
      return node.format ? `${node.type} (${node.format})` : node.type;
  }
}

function PropertyRow({ name, required, node }: { name: string; required: boolean; node: SchemaNode }) {
  return (
    <tr className="border-b border-zinc-100 align-top last:border-0 dark:border-zinc-800">
      <td className="py-2 pr-4 font-mono text-base whitespace-nowrap text-zinc-900 dark:text-zinc-100">
        {name}
        {required && <span className="ml-1 text-red-500">*</span>}
      </td>
      <td className="py-2 pr-4 font-mono text-sm whitespace-nowrap text-zinc-600 dark:text-zinc-100">
        {typeLabel(node)}
      </td>
      <td className="py-2 text-base text-zinc-700 [&_a]:underline [&_code]:font-mono [&_code]:text-sm dark:text-zinc-100">
        {node.description && (
          <p className="mb-1" dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(node.description) }} />
        )}
        {node.kind === "object" && node.properties.length > 0 && (
          <details className="mt-1">
            <summary className="cursor-pointer text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-200 dark:hover:text-zinc-200">
              {node.properties.length} nested field{node.properties.length === 1 ? "" : "s"}
            </summary>
            <div className="mt-2 border-l border-zinc-200 pl-3 dark:border-zinc-700">
              <SchemaTree node={node} />
            </div>
          </details>
        )}
        {node.kind === "array" && node.items.kind === "object" && node.items.properties.length > 0 && (
          <details className="mt-1">
            <summary className="cursor-pointer text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-200 dark:hover:text-zinc-200">
              array item fields
            </summary>
            <div className="mt-2 border-l border-zinc-200 pl-3 dark:border-zinc-700">
              <SchemaTree node={node.items} />
            </div>
          </details>
        )}
      </td>
    </tr>
  );
}

export function SchemaTree({ node }: { node: SchemaNode }) {
  if (node.kind === "ref-limit") {
    return (
      <p className="font-mono text-sm text-zinc-600 dark:text-zinc-200">
        {node.refName} (see resource docs)
      </p>
    );
  }

  if (node.kind === "primitive") {
    return (
      <p className="text-base text-zinc-700 [&_a]:underline [&_code]:font-mono [&_code]:text-sm dark:text-zinc-100">
        <span className="font-mono text-sm">{typeLabel(node)}</span>
        {node.enumValues && (
          <span className="ml-2 font-mono text-sm text-zinc-600 dark:text-zinc-200">
            enum: {node.enumValues.join(", ")}
          </span>
        )}
        {node.description && (
          <span
            className="block"
            dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(node.description) }}
          />
        )}
      </p>
    );
  }

  if (node.kind === "array") {
    return (
      <div>
        <p className="mb-2 font-mono text-sm text-zinc-600 dark:text-zinc-200">
          array of {typeLabel(node.items)}
        </p>
        <SchemaTree node={node.items} />
      </div>
    );
  }

  if (node.kind === "union") {
    return (
      <div className="space-y-3">
        {node.variants.map((variant, i) => (
          <div key={i} className="rounded border border-zinc-200 p-2 dark:border-zinc-800">
            <p className="mb-1 font-mono text-sm text-zinc-600 dark:text-zinc-200">
              {node.unionType} option {i + 1}: {typeLabel(variant)}
            </p>
            <SchemaTree node={variant} />
          </div>
        ))}
      </div>
    );
  }

  // object
  if (node.properties.length === 0) {
    return <p className="text-base text-zinc-600 dark:text-zinc-200">object (no properties in spec)</p>;
  }

  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="border-b border-zinc-200 text-left text-sm uppercase tracking-wide text-zinc-600 dark:border-zinc-800 dark:text-zinc-200">
          <th className="pb-2 pr-4 font-medium">Field</th>
          <th className="pb-2 pr-4 font-medium">Type</th>
          <th className="pb-2 font-medium">Description</th>
        </tr>
      </thead>
      <tbody>
        {node.properties.map((prop) => (
          <PropertyRow key={prop.name} {...prop} />
        ))}
      </tbody>
    </table>
  );
}
