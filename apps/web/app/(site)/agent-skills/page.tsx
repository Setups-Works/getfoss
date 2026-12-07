import type { Metadata } from "next";
import { CollectionPage } from "@/components/CollectionPage";
import { COLLECTIONS } from "@/lib/collections";

export const revalidate = 600;

const c = COLLECTIONS["agent-skills"];
export const metadata: Metadata = { title: c.title, description: c.description, alternates: { canonical: c.path } };

export default function AgentSkills() {
  return <CollectionPage id="agent-skills">A skill is a folder with a SKILL.md file that teaches an AI agent a task. Open a project to get its source, then copy the skill folder into your agent’s skills folder (for Claude Code, <code>~/.claude/skills/</code>). Skills can run code on your computer, so read one before you add it.</CollectionPage>;
}
