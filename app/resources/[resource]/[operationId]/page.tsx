import Link from "next/link";
import { notFound } from "next/navigation";
import { MethodBadge } from "@/components/MethodBadge";
import { SchemaTree } from "@/components/SchemaTree";
import { renderInlineMarkdown } from "@/lib/markdown";
import {
  getAllEndpoints,
  getEndpoint,
  resolveSchema,
  RESOURCE_LABELS,
  type Resource,
} from "@/lib/spec";

export function generateStaticParams() {
  return getAllEndpoints().map((e) => ({ resource: e.resource, operationId: e.operationId }));
}

export default async function EndpointPage({
  params,
}: {
  params: Promise<{ resource: string; operationId: string }>;
}) {
  const { resource: resourceParam, operationId } = await params;
  const resource = resourceParam as Resource;
  const endpoint = getEndpoint(resource, operationId);
  if (!endpoint) notFound();

  const pathParams = endpoint.parameters.filter((p) => p.in === "path");
  const queryParams = endpoint.parameters.filter((p) => p.in === "query");
  const requestSchema = endpoint.requestSchema ? resolveSchema(endpoint.requestSchema) : null;
  const responseSchema = endpoint.responseSchema ? resolveSchema(endpoint.responseSchema) : null;

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
      <Link
        href={`/resources/${resource}`}
        className="mb-6 inline-block text-sm text-zinc-600 hover:underline dark:text-zinc-200"
      >
        &larr; {RESOURCE_LABELS[resource]}
      </Link>

      <div className="mb-2 flex items-center gap-3">
        <MethodBadge method={endpoint.method} />
        <code className="text-sm text-zinc-700 dark:text-zinc-100">{endpoint.path}</code>
      </div>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        {endpoint.summary}
      </h1>
      {endpoint.description && (
        <div
          className="prose-sm mb-10 max-w-none text-zinc-700 [&_a]:underline [&_code]:font-mono [&_code]:text-sm dark:text-zinc-100"
          dangerouslySetInnerHTML={{ __html: endpoint.description }}
        />
      )}

      {pathParams.length > 0 && (
        <Section title="Path parameters">
          <ParamTable params={pathParams} />
        </Section>
      )}

      {queryParams.length > 0 && (
        <Section title="Query parameters">
          <ParamTable params={queryParams} />
        </Section>
      )}

      {requestSchema && (
        <Section title="Request body">
          <SchemaTree node={requestSchema} />
        </Section>
      )}

      {responseSchema && (
        <Section title="Response">
          <SchemaTree node={responseSchema} />
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-10">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-200">
        {title}
      </h2>
      {children}
    </div>
  );
}

function ParamTable({
  params,
}: {
  params: { name: string; required?: boolean; description?: string; schema?: unknown }[];
}) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="border-b border-zinc-200 text-left text-sm uppercase tracking-wide text-zinc-600 dark:border-zinc-800 dark:text-zinc-200">
          <th className="pb-2 pr-4 font-medium">Name</th>
          <th className="pb-2 font-medium">Description</th>
        </tr>
      </thead>
      <tbody>
        {params.map((param) => (
          <tr
            key={param.name}
            className="border-b border-zinc-100 align-top last:border-0 dark:border-zinc-800"
          >
            <td className="py-2 pr-4 font-mono text-base whitespace-nowrap text-zinc-900 dark:text-zinc-100">
              {param.name}
              {param.required && <span className="ml-1 text-red-500">*</span>}
            </td>
            <td
              className="py-2 text-base text-zinc-700 [&_a]:underline [&_code]:font-mono [&_code]:text-sm dark:text-zinc-100"
              dangerouslySetInnerHTML={{
                __html: param.description ? renderInlineMarkdown(param.description) : "",
              }}
            />
          </tr>
        ))}
      </tbody>
    </table>
  );
}
