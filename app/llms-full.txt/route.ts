import { ensureRuntime } from "@/lib/admin/runtime";
import { llmsFull } from "@/lib/llms";

export const revalidate = 3600;

export async function GET() {
  await ensureRuntime();
  return new Response(llmsFull(), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
