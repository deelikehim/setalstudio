import { projects as staticProjects } from "@/lib/content";
import heroImg from "@/assets/hero.jpg";

export const PROJECT_TYPES = ["Website", "Logo", "Web App", "E-commerce", "Mobile App", "Branding", "Other"] as const;

export type PortfolioRow = {
  id: string;
  slug: string;
  client: string;
  title: string;
  project_type: string;
  category: string;
  year: string;
  image_url: string | null;
  url: string | null;
  span: string;
  home_position: number | null;
  work_position: number | null;
  is_published: boolean;
};

export type PortfolioItem = {
  slug: string;
  client: string;
  title: string;
  type: string;
  category: string;
  year: string;
  image: string;
  span: string;
  url?: string;
  homePosition: number | null;
  workPosition: number | null;
};

const staticImages = new Map(staticProjects.map((p) => [p.slug, p.image]));

export function toItem(r: PortfolioRow): PortfolioItem {
  return {
    slug: r.slug,
    client: r.client,
    title: r.title,
    type: r.project_type,
    category: r.category || r.project_type,
    year: r.year,
    image: r.image_url || staticImages.get(r.slug) || heroImg,
    span: r.span || "md:col-span-5",
    ...(r.url ? { url: r.url } : {}),
    homePosition: r.home_position,
    workPosition: r.work_position,
  };
}

/** Static list used before the saved list loads (or if it fails). */
export const fallbackItems: PortfolioItem[] = staticProjects.map((p, i) => ({
  slug: p.slug, client: p.client, title: p.title, type: p.category.split(" / ")[0] ?? "Website",
  category: p.category, year: p.year, image: p.image, span: p.span,
  ...(p.url ? { url: p.url } : {}),
  homePosition: i < 6 ? i + 1 : null, workPosition: i + 1,
}));

/** Homepage: only items with a homepage position, lowest first. */
export function homeOrder<T extends { homePosition: number | null }>(items: T[]): T[] {
  return items.filter((i) => i.homePosition != null).sort((a, b) => a.homePosition! - b.homePosition!);
}

/** Work page: only items with a Work position, lowest first. */
export function workOrder<T extends { workPosition: number | null }>(items: T[]): T[] {
  return items.filter((i) => i.workPosition != null).sort((a, b) => a.workPosition! - b.workPosition!);
}

export function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
}
