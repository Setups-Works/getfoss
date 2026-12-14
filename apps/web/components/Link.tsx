"use client";
import NextLink from "next/link";
import type { ComponentProps } from "react";
import { withLocale } from "@/lib/i18n";
import { useLocale } from "@/lib/useLocale";

/** next/link that stays in the current language. */
export default function Link({ href, ...rest }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  return <NextLink {...rest} href={typeof href === "string" ? withLocale(href, locale) : href} />;
}
