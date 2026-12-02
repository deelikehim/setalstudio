import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";
import { PROJECT_TYPES, slugify, toItem, type PortfolioRow } from "@/lib/portfolio";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Studio Admin — SETAL Studio" },
      { name: "description", content: "Private portfolio manager for SETAL Studio." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Studio Admin — SETAL Studio" },
      { property: "og:description", content: "Private portfolio manager for SETAL Studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

const field = "w-full bg-card border border-border rounded-md px-4 py-3 text-sm focus:outline-none focus:border-accent";
const label = "font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-2 block";
const btn = "px-4 py-2 rounded-full text-xs uppercase tracking-widest transition-all";

function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setIsAdmin(null); return; }
    supabase.from("user_roles").select("role").eq("user_id", session.user.id).eq("role", "admin")
      .then(({ data }) => setIsAdmin(!!data?.length));
  }, [session]);

  return (
    <section className="pt-40 pb-32 px-6 sm:px-10 min-h-screen">
      <Toaster />
      <div className="max-w-[1200px] mx-auto">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-accent mb-4">[ Private ] Studio admin</p>
        {!ready ? null : !session ? <SignIn /> : isAdmin === null ? <p className="text-muted-foreground">Checking access…</p> : !isAdmin ? (
          <div>
            <p className="mb-6">This account does not have admin access.</p>
            <button className={`${btn} border border-border`} onClick={() => supabase.auth.signOut()}>Sign out</button>
          </div>
        ) : <Manager email={session.user.email ?? ""} />}
      </div>
    </section>
  );
}

function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) toast.error("Sign-in failed. Check your email and password.");
  };
  return (
    <form onSubmit={submit} className="max-w-md space-y-5">
      <h1 className="font-display text-5xl font-extrabold tracking-tighter mb-6">Sign in</h1>
      <div><label className={label} htmlFor="em">Email</label><input id="em" type="email" required className={field} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div><label className={label} htmlFor="pw">Password</label><input id="pw" type="password" required className={field} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      <button disabled={busy} className={`${btn} bg-gradient-chromatic text-background px-8 py-3`}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

type Draft = { id?: string; client: string; title: string; project_type: string; category: string; year: string; url: string; image_url: string; span: string; is_published: boolean; onHome: boolean; onWork: boolean };
const emptyDraft: Draft = { client: "", title: "", project_type: "Website", category: "", year: String(new Date().getFullYear()), url: "", image_url: "", span: "md:col-span-5", is_published: true, onHome: true, onWork: true };
const spans = [
  { v: "md:col-span-7 md:row-span-2", l: "Large" },
  { v: "md:col-span-5", l: "Medium" },
  { v: "md:col-span-4", l: "Small" },
  { v: "md:col-span-3", l: "Extra small" },
];

function Manager({ email }: { email: string }) {
  const qc = useQueryClient();
  const { data: rows = [], refetch } = useQuery({
    queryKey: ["portfolio", "admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("portfolio_projects").select("*").order("created_at");
      if (error) throw error;
      return data as PortfolioRow[];
    },
  });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tab, setTab] = useState<"home" | "work">("home");

  const reload = async () => { await refetch(); qc.invalidateQueries({ queryKey: ["portfolio", "public"] }); };

  const key = tab === "home" ? "home_position" : "work_position";
  const placed = rows.filter((r) => r[key] != null).sort((a, b) => a[key]! - b[key]!);
  const unplaced = rows.filter((r) => r[key] == null);

  const saveOrder = async (list: PortfolioRow[]) => {
    const results = await Promise.all(list.map((r, i) => supabase.from("portfolio_projects").update(key === "home_position" ? { home_position: i + 1 } : { work_position: i + 1 }).eq("id", r.id)));
    if (results.some((r) => r.error)) toast.error("Could not save the order");
    await reload();
  };
  const move = (idx: number, dir: -1 | 1) => {
    const list = [...placed];
    const j = idx + dir;
    if (j < 0 || j >= list.length) return;
    [list[idx], list[j]] = [list[j]!, list[idx]!];
    saveOrder(list);
  };
  const setPlacement = async (r: PortfolioRow, on: boolean) => {
    const { error } = await supabase.from("portfolio_projects").update(key === "home_position" ? { home_position: on ? placed.length + 1 : null } : { work_position: on ? placed.length + 1 : null }).eq("id", r.id);
    if (error) toast.error("Could not update"); else if (!on) await saveOrder(placed.filter((p) => p.id !== r.id)); else await reload();
  };
  const remove = async (r: PortfolioRow) => {
    if (!confirm(`Delete "${r.client}"?`)) return;
    const { error } = await supabase.from("portfolio_projects").delete().eq("id", r.id);
    if (error) toast.error("Could not delete"); else { toast.success("Deleted"); await reload(); }
  };
  const togglePublish = async (r: PortfolioRow) => {
    await supabase.from("portfolio_projects").update({ is_published: !r.is_published }).eq("id", r.id);
    await reload();
  };
  const edit = (r: PortfolioRow) => setDraft({
    id: r.id, client: r.client, title: r.title, project_type: r.project_type, category: r.category, year: r.year,
    url: r.url ?? "", image_url: r.image_url ?? "", span: r.span, is_published: r.is_published,
    onHome: r.home_position != null, onWork: r.work_position != null,
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <h1 className="font-display text-5xl md:text-6xl font-extrabold tracking-tighter">Your <span className="italic font-serif font-medium text-gradient">work</span></h1>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground hidden sm:inline">{email}</span>
          <button className={`${btn} bg-gradient-chromatic text-background`} onClick={() => setDraft({ ...emptyDraft })}>+ Add project</button>
          <button className={`${btn} border border-border`} onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </div>

      {draft && <Editor draft={draft} rows={rows} onClose={() => setDraft(null)} onSaved={async () => { setDraft(null); await reload(); }} />}

      <div className="flex gap-2 mb-6">
        {(["home", "work"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`${btn} ${tab === t ? "bg-foreground text-background" : "border border-border"}`}>
            {t === "home" ? "Homepage order" : "Work page order"}
          </button>
        ))}
      </div>

      <ol className="space-y-3 mb-12">
        {placed.map((r, i) => (
          <li key={r.id} className="flex items-center gap-4 border border-border rounded-md p-3 bg-card">
            <span className="font-mono text-gold w-8 text-center">{String(i + 1).padStart(2, "0")}</span>
            <img src={toItem(r).image} alt="" className="size-14 object-cover rounded" />
            <div className="flex-1 min-w-0">
              <p className="font-display font-bold truncate">{r.client} {!r.is_published && <span className="text-xs text-muted-foreground">(hidden)</span>}</p>
              <p className="text-xs text-muted-foreground truncate">{r.project_type} · {r.category} · {r.year}</p>
            </div>
            <div className="flex flex-wrap gap-1 justify-end">
              <button aria-label="Move up" className={`${btn} border border-border px-3`} onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
              <button aria-label="Move down" className={`${btn} border border-border px-3`} onClick={() => move(i, 1)} disabled={i === placed.length - 1}>↓</button>
              <button className={`${btn} border border-border`} onClick={() => edit(r)}>Edit</button>
              <button className={`${btn} border border-border`} onClick={() => togglePublish(r)}>{r.is_published ? "Hide" : "Publish"}</button>
              <button className={`${btn} border border-border`} onClick={() => setPlacement(r, false)}>Remove from page</button>
              <button className={`${btn} border border-destructive text-destructive`} onClick={() => remove(r)}>Delete</button>
            </div>
          </li>
        ))}
        {placed.length === 0 && <p className="text-muted-foreground">No projects on this page yet.</p>}
      </ol>

      {unplaced.length > 0 && (
        <div>
          <p className={label}>Not on the {tab === "home" ? "homepage" : "Work page"}</p>
          <ul className="space-y-2">
            {unplaced.map((r) => (
              <li key={r.id} className="flex items-center gap-4 border border-dashed border-border rounded-md p-3">
                <span className="flex-1 truncate">{r.client} <span className="text-xs text-muted-foreground">· {r.project_type}</span></span>
                <button className={`${btn} border border-border`} onClick={() => setPlacement(r, true)}>Add to page</button>
                <button className={`${btn} border border-border`} onClick={() => edit(r)}>Edit</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Editor({ draft, rows, onClose, onSaved }: { draft: Draft; rows: PortfolioRow[]; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState<Draft>(draft);
  const [busy, setBusy] = useState(false);
  const [customType, setCustomType] = useState(!PROJECT_TYPES.includes(draft.project_type as (typeof PROJECT_TYPES)[number]));
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  const upload = async (file: File) => {
    setBusy(true);
    const path = `${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, ""))}.${file.name.split(".").pop() ?? "jpg"}`;
    const { error } = await supabase.storage.from("portfolio").upload(path, file, { contentType: file.type });
    if (error) { setBusy(false); toast.error("Upload failed"); return; }
    const { data } = await supabase.storage.from("portfolio").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    setBusy(false);
    if (data?.signedUrl) { set("image_url", data.signedUrl); toast.success("Image uploaded"); }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!d.client.trim()) { toast.error("Enter a client or project name"); return; }
    setBusy(true);
    const existing = rows.find((r) => r.id === d.id);
    const nextPos = (k: "home_position" | "work_position") => Math.max(0, ...rows.map((r) => r[k] ?? 0)) + 1;
    const payload = {
      client: d.client.trim(), title: d.title.trim(), project_type: d.project_type.trim() || "Other",
      category: d.category.trim() || d.project_type, year: d.year.trim(), url: d.url.trim() || null,
      image_url: d.image_url.trim() || null, span: d.span, is_published: d.is_published,
      home_position: d.onHome ? (existing?.home_position ?? nextPos("home_position")) : null,
      work_position: d.onWork ? (existing?.work_position ?? nextPos("work_position")) : null,
    };
    const { error } = d.id
      ? await supabase.from("portfolio_projects").update(payload).eq("id", d.id)
      : await supabase.from("portfolio_projects").insert({ ...payload, slug: `${slugify(d.client)}-${Date.now().toString(36)}` });
    setBusy(false);
    if (error) { toast.error("Could not save project"); return; }
    toast.success("Saved");
    onSaved();
  };

  return (
    <form onSubmit={save} className="glass rounded-lg p-6 md:p-8 mb-12 grid md:grid-cols-2 gap-5">
      <h2 className="md:col-span-2 font-display text-3xl font-extrabold">{d.id ? "Edit project" : "New project"}</h2>
      <div><label className={label}>Client / project name *</label><input className={field} value={d.client} onChange={(e) => set("client", e.target.value)} /></div>
      <div><label className={label}>Headline</label><input className={field} value={d.title} onChange={(e) => set("title", e.target.value)} /></div>
      <div>
        <label className={label}>Type</label>
        <select className={field} value={customType ? "__custom" : d.project_type} onChange={(e) => {
          if (e.target.value === "__custom") { setCustomType(true); set("project_type", ""); } else { setCustomType(false); set("project_type", e.target.value); }
        }}>
          {PROJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          <option value="__custom">Something else…</option>
        </select>
        {customType && <input className={`${field} mt-2`} placeholder="e.g. Brand video" value={d.project_type} onChange={(e) => set("project_type", e.target.value)} />}
      </div>
      <div><label className={label}>Category label</label><input className={field} placeholder="e.g. Website / Fashion" value={d.category} onChange={(e) => set("category", e.target.value)} /></div>
      <div><label className={label}>Year</label><input className={field} value={d.year} onChange={(e) => set("year", e.target.value)} /></div>
      <div><label className={label}>Live link</label><input className={field} type="url" placeholder="https://" value={d.url} onChange={(e) => set("url", e.target.value)} /></div>
      <div className="md:col-span-2">
        <label className={label}>Image (upload or paste a link)</label>
        <div className="flex flex-col sm:flex-row gap-3 items-start">
          <input type="file" accept="image/*" className="text-sm" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} />
          <input className={field} placeholder="https://… image link" value={d.image_url} onChange={(e) => set("image_url", e.target.value)} />
          {d.image_url && <img src={d.image_url} alt="" className="size-16 object-cover rounded" />}
        </div>
      </div>
      <div><label className={label}>Homepage card size</label>
        <select className={field} value={d.span} onChange={(e) => set("span", e.target.value)}>{spans.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}</select>
      </div>
      <div className="flex flex-col gap-2 justify-end text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={d.onHome} onChange={(e) => set("onHome", e.target.checked)} /> Show on homepage</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={d.onWork} onChange={(e) => set("onWork", e.target.checked)} /> Show on Work page</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={d.is_published} onChange={(e) => set("is_published", e.target.checked)} /> Published (visible to visitors)</label>
      </div>
      <div className="md:col-span-2 flex gap-3">
        <button disabled={busy} className={`${btn} bg-gradient-chromatic text-background px-8 py-3`}>{busy ? "Working…" : "Save project"}</button>
        <button type="button" className={`${btn} border border-border`} onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}
