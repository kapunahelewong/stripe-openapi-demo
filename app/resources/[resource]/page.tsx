import Link from "next/link";
import { notFound } from "next/navigation";
import { MethodBadge } from "@/components/MethodBadge";
import { getResourceEndpoints, RESOURCES, RESOURCE_LABELS, type Resource } from "@/lib/spec";

export function generateStaticParams() {
  return RESOURCES.map((resource) => ({ resource }));
}

export default async function ResourcePage({
  params,
}: {
  params: Promise<{ resource: string }>;
}) {
  const { resource: resourceParam } = await params;
  if (!RESOURCES.includes(resourceParam as Resource)) notFound();
  const resource = resourceParam as Resource;
  const endpoints = getResourceEndpoints(resource);

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
      <Link
        href="/"
        className="mb-6 inline-block text-sm text-zinc-600 hover:underline dark:text-zinc-200"
      >
        &larr; All resources
      </Link>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        {RESOURCE_LABELS[resource]}
      </h1>
      <p className="mb-8 font-mono text-xs text-zinc-600 dark:text-zinc-200">
        {endpoints.length} endpoints
      </p>

      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {endpoints.map((endpoint) => (
          <li key={endpoint.operationId}>
            <Link
              href={`/resources/${resource}/${endpoint.operationId}`}
              className="flex items-start gap-3 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              <MethodBadge method={endpoint.method} />
              <div>
                <p className="font-mono text-base text-zinc-800 dark:text-zinc-200">{endpoint.path}</p>
                <p className="text-base text-zinc-600 dark:text-zinc-200">{endpoint.summary}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
