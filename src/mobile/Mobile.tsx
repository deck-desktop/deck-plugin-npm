// Scripts on Deck's phone app (the `Mobile` export), drawn with Deck's phone kit: this project's package.json scripts,
// each run on the PC with a tap, and the runs Deck holds, each with its state, its address and the last of its output,
// to restart or stop. The runs live in the PC's copy of this plugin (store.ts), so the phone reads what that copy
// publishes for the MCP tools (plugin-npm-runs, its last 200 lines) every 1.5 s, and asks it to act through the kit's
// command, which arrives there as the MCP tools' commands do. Scripts typed in a terminal are the terminal's: not here.
import { useEffect, useRef, useState } from "react";
import { Loader2, Package, Play, RotateCw, Square } from "lucide-react";
import { configRead } from "../../shim/bridge.js";
import { Button, Group, Row, Stack, command, toast, useNav } from "../../shim/mobile.js";
import { norm, packageLabel } from "../detect.js";
import { scanPackages, type Pkg } from "../packages.js";

interface Line { ts: number; kind: string; text: string }
interface PubRun { id: string; cwd: string; pkg: string; script: string; pm: string; status: string; code: number | null; urls: string[]; log: Line[] }

const POLL_MS = 1500;
const mono = { fontFamily: '"Cascadia Mono", ui-monospace, Consolas, monospace' };
const errOf = (e: unknown) => String((e as Error)?.message ?? e);
const label = (r: { pkg: string; script: string }) => (r.pkg ? `${r.pkg} › ${r.script}` : r.script);
const keyOf = (r: { cwd: string; script: string }) => `${norm(r.cwd)}|${r.script}`;
const dot = (r: PubRun) => r.status === "running" ? "rgb(var(--tone-green-400))" : r.status === "stopping" ? "rgb(var(--tone-amber-400))" : r.code ? "rgb(var(--tone-red-400))" : "var(--text-muted)";
const stateText = (r: PubRun) => r.status === "running" ? (r.urls[0]?.replace(/^https?:\/\//, "") ?? "Running") : r.status === "stopping" ? "Stopping…" : r.code ? `Exited with code ${r.code}` : r.code === 0 ? "Done" : "Stopped";
const LINE: Record<string, string> = { out: "text-text-secondary", err: "text-amber-300/90", deck: "text-emerald-400" };

/** The runs the PC's copy publishes, read every 1.5 s while the phone shows this. */
function useRuns() {
  const [runs, setRuns] = useState<PubRun[] | null>(null);
  const last = useRef("");
  useEffect(() => {
    const read = () => configRead("plugin-npm-runs").then((t) => {
      if (t === last.current) return;
      last.current = t;
      setRuns(t.trim() ? (JSON.parse(t) as { runs: PubRun[] }).runs ?? [] : []);
    }).catch((e) => { console.warn("[npm] reading the runs failed", e); setRuns((r) => r ?? []); });
    void read();
    const iv = setInterval(() => { if (!document.hidden) void read(); }, POLL_MS);
    return () => clearInterval(iv);
  }, []);
  return runs;
}

const ask = (op: string, args: Record<string, unknown>, what: string) =>
  command(op, args).catch((e: unknown) => { console.warn("[npm]", op, "failed", e); toast(`Could not ${what}: ${errOf(e)}`, "error"); });

/** One run, followed by its folder and script: a restart starts a new run in its place, which this then shows. */
function RunScreen({ first }: { first: PubRun }) {
  const runs = useRuns();
  const key = keyOf(first);
  const r = runs?.filter((x) => keyOf(x) === key).at(-1) ?? first;
  const end = useRef<HTMLDivElement>(null);
  const newest = r.log.at(-1)?.ts ?? 0;
  useEffect(() => { end.current?.scrollIntoView(); }, [newest, r.id]);
  const live = r.status !== "ended";
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-5 pb-2 pt-3">
        <div className="flex items-center gap-2 text-[14px] text-text-secondary"><span className="size-2.5 rounded-full" style={{ background: dot(r) }} />{stateText(r)}</div>
        {r.urls.length > 0 && <div className="mt-1 truncate text-[13px] text-text-muted" style={mono}>{r.urls.join("  ")}</div>}
      </div>
      <div className="min-h-0 flex-1 overflow-auto border-y border-subtle bg-app px-4 py-2 text-[12px] leading-[1.55]" style={mono}>
        {r.log.length ? r.log.map((l, i) => <div key={i} className={"whitespace-pre-wrap break-words " + (LINE[l.kind] ?? "")}>{l.text}</div>)
          : <div className="py-2 font-sans text-[14px] text-text-muted">{live ? "Waiting for output…" : "No output kept."}</div>}
        <div ref={end} />
      </div>
      <div className="flex shrink-0 gap-2 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
        <Button icon={<RotateCw size={17} />} disabled={r.status === "stopping"} onClick={() => void ask("restart", { id: r.id }, "restart it")} className="flex-1">{live ? "Restart" : "Run again"}</Button>
        {live && <Button kind="danger" icon={r.status === "stopping" ? <Loader2 size={16} className="animate-spin" /> : <Square size={16} />} disabled={r.status === "stopping"}
          onClick={() => void ask("stop", { id: r.id }, "stop it")} className="flex-1">Stop</Button>}
      </div>
    </div>
  );
}

function Scripts({ p, runs, open }: { p: Pkg; runs: PubRun[]; open: (r: PubRun) => void }) {
  const live = new Set(runs.filter((r) => r.status !== "ended").map(keyOf));
  const run = (script: string) => {
    const k = keyOf({ cwd: p.dir, script });
    if (live.has(k)) { const r = runs.filter((x) => keyOf(x) === k).at(-1); if (r) open(r); return; }
    void ask("start", { cwd: p.dir, pkg: p.name, script, pm: p.pm }, `run ${script}`).then(() => toast(`Started ${script} on the PC`));
  };
  return (
    <>
      {Object.entries(p.scripts).map(([name, body]) => (
        <Row key={name} icon={live.has(keyOf({ cwd: p.dir, script: name })) ? <span className="size-2.5 rounded-full" style={{ background: "rgb(var(--tone-green-400))" }} /> : <Play size={18} />}
          label={name} note={<span className="block truncate" style={mono}>{body}</span>} chevron={false} onClick={() => run(name)} />
      ))}
    </>
  );
}

function PackageScreen({ p, root }: { p: Pkg; root: string }) {
  const nav = useNav();
  const runs = useRuns() ?? [];
  return <div className="min-h-0 flex-1 overflow-y-auto pb-8"><Group title={packageLabel(root, p.dir, p.name)}><Scripts p={p} runs={runs} open={(r) => nav.push(<RunScreen first={r} />, label(r))} /></Group></div>;
}

function Home({ cwd }: { cwd: string }) {
  const nav = useNav();
  const runs = useRuns();
  const [pkgs, setPkgs] = useState<Pkg[] | null>(null);
  useEffect(() => { scanPackages(cwd).then(setPkgs, (e) => { console.warn("[npm] reading the packages failed", e); setPkgs([]); }); }, [cwd]);
  const open = (r: PubRun) => nav.push(<RunScreen first={r} />, label(r));
  const here = (r: PubRun) => cwd.split("|").some((c) => norm(r.cwd).startsWith(norm(c)));
  const mine = (runs ?? []).filter(here), others = (runs ?? []).filter((r) => !here(r));
  const rows = (list: PubRun[]) => list.map((r) => (
    <Row key={r.id} icon={<span className="size-2.5 rounded-full" style={{ background: dot(r) }} />} label={label(r)} note={stateText(r)} onClick={() => open(r)} />
  ));
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-8">
      {mine.length > 0 && <Group title="Runs">{rows(mine)}</Group>}
      {pkgs === null ? <p className="mx-5 mt-4 text-[14px] text-text-muted">Reading the package.json scripts…</p>
        : !pkgs.length ? <div className="mx-5 mt-6 flex items-start gap-3 text-[14px] leading-snug text-text-muted"><Package size={19} className="mt-0.5 shrink-0" />No package.json with scripts in this project.</div>
        : pkgs.length === 1 ? <Group title="Scripts" foot="Runs on the PC. A script already running opens its output."><Scripts p={pkgs[0]} runs={runs ?? []} open={open} /></Group>
        : <Group title="Packages">{pkgs.map((p) => <Row key={p.dir} icon={<Package size={19} />} label={packageLabel(cwd, p.dir, p.name)} note={`${Object.keys(p.scripts).length} scripts${p.pm === "npm" ? "" : ` · ${p.pm}`}`}
            onClick={() => nav.push(<PackageScreen p={p} root={cwd} />, packageLabel(cwd, p.dir, p.name))} />)}</Group>}
      {others.length > 0 && <Group title="In other projects">{rows(others)}</Group>}
    </div>
  );
}

export function Mobile({ cwd = "" }: { cwd?: string }) {
  return <div className="flex h-full min-h-0 flex-col bg-app text-text-primary"><Stack root={<Home cwd={cwd} />} /></div>;
}
