import { readFileSync } from "node:fs";
import path from "node:path";

// The resources this portfolio explorer covers. Stripe's full spec has
// 400+ paths across 1000+ operations, so we deliberately parse a curated
// slice of it so the generated site (and this codebase) stays small.
export const RESOURCES = [
  "customers",
  "payment_intents",
  "charges",
  "invoices",
  "products",
] as const;

export type Resource = (typeof RESOURCES)[number];

export const RESOURCE_LABELS: Record<Resource, string> = {
  customers: "Customers",
  payment_intents: "Payment Intents",
  charges: "Charges",
  invoices: "Invoices",
  products: "Products",
};

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;
type HttpMethod = (typeof HTTP_METHODS)[number];

interface RawOperation {
  operationId: string;
  summary?: string;
  description?: string;
  parameters?: RawParameter[];
  requestBody?: {
    content?: Record<string, { schema?: unknown }>;
  };
  responses?: Record<string, { description?: string; content?: Record<string, { schema?: unknown }> }>;
}

interface RawParameter {
  name: string;
  in: "path" | "query" | "header";
  required?: boolean;
  description?: string;
  schema?: unknown;
}

interface RawSpec {
  info: { title: string; version: string };
  paths: Record<string, Partial<Record<HttpMethod, RawOperation>>>;
  components: { schemas: Record<string, unknown> };
}

export interface Endpoint {
  resource: Resource;
  operationId: string;
  method: HttpMethod;
  path: string;
  summary: string;
  description: string;
  parameters: RawParameter[];
  requestSchema: unknown;
  responseSchema: unknown;
}

let cachedSpec: RawSpec | null = null;

export function loadSpec(): RawSpec {
  if (cachedSpec) return cachedSpec;
  const specPath = path.join(process.cwd(), "data", "spec.json");
  let raw: string;
  try {
    raw = readFileSync(specPath, "utf-8");
  } catch {
    throw new Error(
      `Could not read ${specPath}. Run "npm run fetch-spec" to download Stripe's OpenAPI spec first.`,
    );
  }
  cachedSpec = JSON.parse(raw) as RawSpec;
  return cachedSpec;
}

export function getSpecInfo(): { title: string; version: string } {
  return loadSpec().info;
}

function resourceForPath(pathKey: string): Resource | null {
  const segments = pathKey.replace(/^\//, "").split("/");
  if (segments[0] !== "v1") return null;
  const candidate = segments[1] as Resource;
  return RESOURCES.includes(candidate) ? candidate : null;
}

function firstJsonSchema(content?: Record<string, { schema?: unknown }>): unknown {
  if (!content) return null;
  return (
    content["application/json"]?.schema ??
    content["application/x-www-form-urlencoded"]?.schema ??
    null
  );
}

function toEndpoint(resource: Resource, pathKey: string, method: HttpMethod, op: RawOperation): Endpoint {
  const successResponse = op.responses?.["200"] ?? op.responses?.["201"];
  return {
    resource,
    operationId: op.operationId,
    method,
    path: pathKey,
    summary: op.summary ?? op.operationId,
    description: op.description ?? "",
    parameters: op.parameters ?? [],
    requestSchema: firstJsonSchema(op.requestBody?.content),
    responseSchema: firstJsonSchema(successResponse?.content),
  };
}

export function getAllEndpoints(): Endpoint[] {
  const spec = loadSpec();
  const endpoints: Endpoint[] = [];
  for (const [pathKey, methods] of Object.entries(spec.paths)) {
    const resource = resourceForPath(pathKey);
    if (!resource) continue;
    for (const method of HTTP_METHODS) {
      const op = methods[method];
      if (op) endpoints.push(toEndpoint(resource, pathKey, method, op));
    }
  }
  return endpoints;
}

export function getResourceEndpoints(resource: Resource): Endpoint[] {
  return getAllEndpoints()
    .filter((e) => e.resource === resource)
    .sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
}

export function getEndpoint(resource: Resource, operationId: string): Endpoint | undefined {
  return getResourceEndpoints(resource).find((e) => e.operationId === operationId);
}

// --- Schema resolution -----------------------------------------------
// Stripe's schemas are heavily cross-referenced (a Customer links to
// Cards, which link back to Customers, and so on). We resolve $refs into
// a plain tree for rendering, capping recursion so circular references
// can't blow up the build.

export type SchemaNode =
  | { kind: "object"; description?: string; refName?: string; properties: { name: string; required: boolean; node: SchemaNode }[] }
  | { kind: "array"; description?: string; items: SchemaNode }
  | { kind: "union"; description?: string; unionType: "anyOf" | "oneOf"; variants: SchemaNode[] }
  | { kind: "primitive"; description?: string; type: string; format?: string; enumValues?: string[] }
  | { kind: "ref-limit"; description?: string; refName: string };

const MAX_REF_DEPTH = 2;
const MAX_PROPERTIES = 30;
const MAX_UNION_VARIANTS = 6;

function refName(ref: string): string {
  return ref.split("/").pop() ?? ref;
}

export function resolveSchema(schema: unknown, refDepth = 0, visited: Set<string> = new Set()): SchemaNode {
  if (!schema || typeof schema !== "object") {
    return { kind: "primitive", type: "unknown" };
  }
  const s = schema as Record<string, unknown>;

  if (typeof s.$ref === "string") {
    const name = refName(s.$ref);
    if (visited.has(name) || refDepth >= MAX_REF_DEPTH) {
      return { kind: "ref-limit", refName: name };
    }
    const spec = loadSpec();
    const target = spec.components.schemas[name];
    const node = resolveSchema(target, refDepth + 1, new Set(visited).add(name));
    if (node.kind === "object") node.refName = name;
    return node;
  }

  if (Array.isArray(s.anyOf) || Array.isArray(s.oneOf)) {
    const unionType = Array.isArray(s.anyOf) ? "anyOf" : "oneOf";
    const rawVariants = (s.anyOf ?? s.oneOf) as unknown[];
    return {
      kind: "union",
      description: typeof s.description === "string" ? s.description : undefined,
      unionType,
      variants: rawVariants
        .slice(0, MAX_UNION_VARIANTS)
        .map((v) => resolveSchema(v, refDepth, visited)),
    };
  }

  if (s.type === "array") {
    return {
      kind: "array",
      description: typeof s.description === "string" ? s.description : undefined,
      items: resolveSchema(s.items, refDepth, visited),
    };
  }

  if (s.type === "object" || s.properties) {
    const props = (s.properties ?? {}) as Record<string, unknown>;
    const required = new Set((s.required as string[] | undefined) ?? []);
    return {
      kind: "object",
      description: typeof s.description === "string" ? s.description : undefined,
      properties: Object.entries(props)
        .slice(0, MAX_PROPERTIES)
        .map(([name, propSchema]) => ({
          name,
          required: required.has(name),
          node: resolveSchema(propSchema, refDepth, visited),
        })),
    };
  }

  return {
    kind: "primitive",
    description: typeof s.description === "string" ? s.description : undefined,
    type: typeof s.type === "string" ? s.type : "any",
    format: typeof s.format === "string" ? s.format : undefined,
    enumValues: Array.isArray(s.enum) ? (s.enum as string[]) : undefined,
  };
}
