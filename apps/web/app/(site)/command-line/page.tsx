import type { Metadata } from "next";
import { CollectionPage } from "@/components/CollectionPage";
import { COLLECTIONS } from "@/lib/collections";

export const revalidate = 600;

const c = COLLECTIONS["command-line"];
export const metadata: Metadata = { title: c.title, description: c.description, alternates: { canonical: c.path } };

export default function CommandLine() {
  return <CollectionPage id="command-line">Tools you run in a terminal. Open one to copy its install command or get its release files.</CollectionPage>;
}
