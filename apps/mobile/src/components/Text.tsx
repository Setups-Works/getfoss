import type { ReactNode } from "react";
import { Text as NativeText, type TextProps } from "react-native";
import { type Translate, useT } from "@/lib/translate";

function walk(children: ReactNode, t: Translate): ReactNode {
  if (typeof children === "string") return t(children);
  if (!Array.isArray(children)) return children;
  // "{count} apps" arrives in pieces: translate the whole sentence
  if (children.every((c) => typeof c === "string" || typeof c === "number")) return t(children.join(""));
  return children.map((c) => (typeof c === "string" ? t(c) : c));
}

/** React Native's Text in the chosen language. `translate={false}` for names, commands and code. */
export function Text({ children, translate = true, ...props }: TextProps & { translate?: boolean }) {
  const t = useT();
  return <NativeText {...props}>{translate ? walk(children, t) : children}</NativeText>;
}
