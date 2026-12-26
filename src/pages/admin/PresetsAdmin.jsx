import { useMemo, useState } from "react";
import { Check, ChevronDown, Download, ExternalLink, ListChecks, Plus, RotateCcw, Trash2 } from "lucide-react";
import { api } from "../../lib/store";
import { isRobotics } from "../../lib/subjects";
import { LINK_KEYS, NO_PRESENTATION, defaultOutcomes, presetKey } from "../../lib/presets";
import { TOOLS_KEY, toolsOf } from "../../lib/tools";
import { isActive } from "../../lib/visibility";
import { isUrl } from "../../lib/text";
import { GroupEmoji } from "../../components/Badges";
import { toast } from "../../components/Toaster";
import { useAdmin } from "./AdminApp";

// Mỗi môn 1 khối, 3 cột Basic / Advanced / Intensive.
const SUBJECTS = [
  ["Scratch", ["SB", "SA", "SI"]], ["Game Maker", ["GB", "GA", "GI"]], ["Python", ["PTB", "PTA", "PTI"]],
  ["JavaScript", ["JSB", "JSA", "JSI"]], ["Computer Science", ["CSB", "CSA", "CSI"]], ["PRE", ["PREB", "PREA", "PREI"]], ["ARM", ["ARM"]],
];
const LEVEL_NAMES = ["Basic", "Advanced", "Intensive"];
const LABELS = { slidesUrl: "Sách", productUrl: "Sản phẩm", resourceUrl: "Tài nguyên", solutionUrl: "Giải bài" };
const TITLES = { slidesUrl: "Sách bài học", productUrl: "Sản phẩm tham khảo", resourceUrl: "Tài nguyên môn học", solutionUrl: "Thư mục giải bài (lời giải bài tập, đề kiểm tra)" };

// Ô link 1 dòng: nhãn ngắn bên trái, nút mở thử bên phải.
function LinkField({ k, value, onChange }) {
  const bad = value && !isUrl(value);
  return (
    <label title={TITLES[k]} className={`flex items-center overflow-hidden rounded-lg border bg-white text-[13px] focus-within:border-ink ${bad ? "border-coral" : "border-line"}`}>
      <span className={`w-[84px] shrink-0 self-stretch whitespace-nowrap border-r border-line px-2 py-1.5 text-[11px] font-semibold leading-5 ${value && !bad ? "bg-mint/10 text-[#167a5c]" : "bg-paper text-ink-soft"}`}>{LABELS[k]}</span>
      <input className="min-w-0 flex-1 bg-transparent px-2 py-1.5 outline-none placeholder:text-ink-soft/50" placeholder="https://" value={value || ""} onChange={(e) => onChange(e.target.value)} />
      {isUrl(value) && <a href={value} target="_blank" rel="noreferrer" className="shrink-0 px-2 text-ink-soft hover:text-ink" title="Mở thử"><ExternalLink size={13} /></a>}
    </label>
  );
}

// Yêu cầu đầu ra tối thiểu cho buổi 14: mỗi dòng một yêu cầu. Để trống thì dùng nội dung mặc định.
function OutcomesField({ code, value, onChange }) {
  const [open, setOpen] = useState(false);
  const own = (value || "").trim();
  const n = (own || defaultOutcomes(code)).split("\n").filter((x) => x.trim()).length;
  return (
    <div className="rounded-lg border border-line bg-white text-[13px]">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-2 py-1.5 text-left">
        <ListChecks size={14} className="shrink-0 text-ink-soft" />
        <span className="font-semibold">Đầu ra buổi 14</span>
        <span className="truncate text-[11px] text-ink-soft">{n} yêu cầu · {own ? "đã sửa" : "mặc định"}</span>
        <ChevronDown size={14} className={`ml-auto shrink-0 text-ink-soft transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-line p-2">
          <textarea rows={7} value={own ? value : defaultOutcomes(code)} onChange={(e) => onChange(e.target.value === defaultOutcomes(code) ? "" : e.target.value)} className="field !py-1.5 text-[13px] leading-5" />
          <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-soft">
            <span className="flex-1">Mỗi dòng một yêu cầu, hiện ở trang lớp sau bài checkpoint 2.</span>
            {own && <button type="button" onClick={() => onChange("")} className="flex items-center gap-1 font-semibold hover:text-ink"><RotateCcw size={11} /> Về mặc định</button>}
          </div>
        </div>
      )}
    </div>
  );
}

// Phần mềm cần cài của môn, hiện ở đầu trang Tài nguyên. Chưa sửa thì dùng danh sách mặc định.
function ToolsField({ items, own, onChange, onReset }) {
  const [open, setOpen] = useState(false);
  const patch = (i, k, v) => onChange(items.map((t, j) => (j === i ? { ...t, [k]: v } : t)));
  const input = "min-w-0 rounded-md border border-line bg-white px-2 py-1.5 outline-none focus:border-ink";
  return (
    <div className="border-b border-line text-[13px]">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-2 text-left">
        <Download size={14} className="shrink-0 text-ink-soft" />
        <span className="font-semibold">Phần mềm cần cài</span>
        <span className="truncate text-[11px] text-ink-soft">{items.length ? `${items.length} mục` : "chưa có"} · {own ? "đã sửa" : "mặc định"}</span>
        <ChevronDown size={14} className={`ml-auto shrink-0 text-ink-soft transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="space-y-2 px-4 pb-3">
          {items.map((t, i) => (
            <div key={i} className="grid gap-1.5 rounded-lg border border-line bg-paper/60 p-2 md:grid-cols-[1fr_1.4fr_1.6fr_1fr_auto]">
              <input aria-label="Tên phần mềm" className={input} placeholder="Tên" value={t.name || ""} onChange={(e) => patch(i, "name", e.target.value)} />
              <input aria-label="Link tải" className={`${input} ${t.url && !isUrl(t.url) ? "!border-coral" : ""}`} placeholder="https://" value={t.url || ""} onChange={(e) => patch(i, "url", e.target.value)} />
              <input aria-label="Ghi chú" className={input} placeholder="Ghi chú" value={t.note || ""} onChange={(e) => patch(i, "note", e.target.value)} />
              <input aria-label="Lệnh cài" className={`${input} font-mono`} placeholder="Lệnh cài (nếu có)" value={t.cmd || ""} onChange={(e) => patch(i, "cmd", e.target.value)} />
              <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Xoá ${t.name || "mục này"}`} title="Xoá" className="grid place-items-center px-2 py-1.5 text-ink-soft hover:text-coral"><Trash2 size={14} /></button>
            </div>
          ))}
          <div className="flex items-center gap-4 text-xs text-ink-soft">
            <button type="button" onClick={() => onChange([...items, { name: "", url: "", note: "" }])} className="flex items-center gap-1 font-semibold hover:text-ink"><Plus size={13} /> Thêm phần mềm</button>
            {own && <button type="button" onClick={onReset} className="flex items-center gap-1 font-semibold hover:text-ink"><RotateCcw size={12} /> Về mặc định</button>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PresetsAdmin() {
  const { classes, presets, setPresets } = useAdmin();
  const [draft, setDraft] = useState(presets);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(presets);

  const blocks = useMemo(() => {
    const known = new Set(SUBJECTS.flatMap(([, c]) => c));
    const extra = [...new Set(classes.map(presetKey))].filter((k) => k && !known.has(k));
    const list = SUBJECTS.map(([group, codes]) => ({ group, codes }));
    if (extra.length) list.push({ group: "Mã khác", codes: extra });
    const count = (code) => classes.filter((c) => isActive(c) && presetKey(c) === code).length;
    return list.map((b) => ({ ...b, cols: b.codes.map((code) => ({ code, n: count(code), robot: isRobotics({ code }) })) }));
  }, [classes]);

  const set = (code, k, v) => setDraft((d) => ({ ...d, [code]: { ...(d[code] || {}), [k]: v } }));
  const setTools = (group, items) => setDraft((d) => {
    const all = { ...(d[TOOLS_KEY] || {}) };
    if (items) all[group] = items; else delete all[group];
    const { [TOOLS_KEY]: _, ...rest } = d;
    return Object.keys(all).length ? { ...rest, [TOOLS_KEY]: all } : rest;
  });
  const save = async () => {
    const { [TOOLS_KEY]: toolDraft = {}, ...links } = draft;
    // Bỏ dòng để trống hoàn toàn; dòng còn lại phải có tên và link đúng.
    const tools = Object.fromEntries(Object.entries(toolDraft).map(([g, items]) => [g, items
      .map((t) => Object.fromEntries(["name", "url", "note", "cmd"].filter((k) => t[k]?.trim()).map((k) => [k, t[k].trim()])))
      .filter((t) => Object.keys(t).length)]));
    if (Object.values(tools).flat().some((t) => !t.name || !isUrl(t.url))) return toast.err("Mỗi phần mềm cần có tên và link bắt đầu bằng https://");
    const bad = Object.values(links).flatMap((p) => LINK_KEYS.map((k) => p[k])).filter((u) => u && !isUrl(u));
    if (bad.length) return toast.err("Có link chưa đúng (cần bắt đầu bằng https://)");
    const clean = Object.fromEntries(Object.entries(links).map(([c, p]) => [c, Object.fromEntries([...LINK_KEYS, "outcomes"].filter((k) => p[k]?.trim()).map((k) => [k, p[k].trim()]))]).filter(([, p]) => Object.keys(p).length));
    if (Object.keys(tools).length) clean[TOOLS_KEY] = tools;
    setBusy(true);
    try { await api.savePresets(clean); setPresets(clean); setDraft(clean); toast.ok("Đã lưu mẫu"); } catch (e) { toast.err(e.message); }
    setBusy(false);
  };

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-end gap-3 bg-paper/95 px-1 pb-3 pt-1 backdrop-blur">
        <div className="flex-1">
          <h1 className="font-display text-3xl font-extrabold">Mẫu theo mã lớp</h1>
          <p className="text-sm text-ink-soft">Link mặc định cho mọi lớp cùng mã. Lớp nào có link riêng thì dùng link riêng. Cuối khoá đều thuyết trình theo yêu cầu đầu ra, trừ {NO_PRESENTATION.join(" và ")} (thi điểm, xếp hạng).</p>
        </div>
        <button onClick={() => setDraft(presets)} disabled={!dirty} className="btn btn-ghost">Hoàn tác</button>
        <button onClick={save} disabled={!dirty || busy} className="btn btn-primary"><Check size={16} /> {busy ? "Đang lưu..." : "Lưu mẫu"}</button>
      </div>
      <div className="mt-2 space-y-3">
        {blocks.map((b) => (
          <section key={b.group} className="chunk overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-line bg-paper/60 px-4 py-2">
              <GroupEmoji group={b.group} size={28} />
              <h2 className="font-display text-lg font-bold">{b.group}</h2>
              {b.cols[0]?.robot && <span className="text-xs text-ink-soft">· môn robot, chỉ cần link tài nguyên và giải bài</span>}
            </div>
            {b.group !== "Mã khác" && <ToolsField items={toolsOf(b.group, draft)} own={!!draft[TOOLS_KEY]?.[b.group]} onChange={(v) => setTools(b.group, v)} onReset={() => setTools(b.group, null)} />}
            <div className={`grid divide-line max-md:divide-y md:divide-x ${b.cols.length > 1 ? "md:grid-cols-3" : ""}`}>
              {b.cols.map((c, i) => {
                const p = draft[c.code] || {};
                const keys = c.robot ? ["resourceUrl", "solutionUrl"] : LINK_KEYS;
                return (
                  <div key={c.code} className="space-y-1.5 px-4 py-3">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-sm font-bold">{c.code}</span>
                      <span className="text-xs font-semibold text-ink-soft">{b.group === "Mã khác" ? "" : LEVEL_NAMES[i] || ""}</span>
                      <span className="ml-auto font-mono text-[11px] text-ink-soft">{c.n ? `${c.n} lớp đang học` : "chưa có lớp"}</span>
                    </div>
                    {keys.map((k) => <LinkField key={k} k={k} value={p[k]} onChange={(v) => set(c.code, k, v)} />)}
                    {!c.robot && !NO_PRESENTATION.includes(c.code) && <OutcomesField code={c.code} value={p.outcomes} onChange={(v) => set(c.code, "outcomes", v)} />}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
