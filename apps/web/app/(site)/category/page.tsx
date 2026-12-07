import { permanentRedirect } from "next/navigation";

/** /category (no name) shows the category list, which lives at /categories. */
export default function CategoryIndex() {
  permanentRedirect("/categories");
}
