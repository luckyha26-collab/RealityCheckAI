import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Eye, Pencil, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import {
  deleteAnalysis,
  getAnalysis,
  getErrorMessage,
  listAnalyses,
  updateAnalysis,
} from "../../services/adminService";
import type { AdminAnalysis } from "../../services/adminService";
import {
  Badge,
  Modal,
  Pagination,
  formatDateTime,
  iconButton,
  inputClass,
  verdictTone,
} from "./AdminUi";

const PAGE_SIZE = 20;

const MODULE_LABELS: Record<string, string> = {
  image: "Image",
  video: "Video",
  audio: "Audio",
  job_fraud: "Fake Jobs",
  fake_news: "News",
  url: "URL",
  email: "Email",
};

const moduleLabel = (module: string) => MODULE_LABELS[module] ?? module;

const VERDICT_OPTIONS = [
  "fake",
  "real",
  "suspicious",
  "fraudulent",
  "legitimate",
  "phishing / malicious",
  "safe",
  "unknown / inconclusive",
];

const toPercent = (value: number | null): string => {
  if (value === null || value === undefined) return "-";

  const percent = value > 0 && value <= 1 ? value * 100 : value;

  return `${percent.toFixed(1)}%`;
};

const AdminAnalyses = () => {
  const [items, setItems] = useState<AdminAnalysis[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [verdictFilter, setVerdictFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [viewing, setViewing] = useState<AdminAnalysis | null>(null);
  const [viewLoading, setViewLoading] = useState(false);

  const [editing, setEditing] = useState<AdminAnalysis | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editVerdict, setEditVerdict] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<AdminAnalysis | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setOffset(0);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await listAnalyses({
        search: debouncedSearch || undefined,
        module: moduleFilter || undefined,
        verdict: verdictFilter || undefined,
        limit: PAGE_SIZE,
        offset,
      });

      setItems(data.analyses);
      setTotal(data.total);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load analyses."));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, moduleFilter, verdictFilter, offset]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, reloadKey]);

  // ---- view ----

  const openView = async (item: AdminAnalysis) => {
    setViewing(item);
    setViewLoading(true);

    try {
      setViewing(await getAnalysis(item.id));
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load the details."));
    } finally {
      setViewLoading(false);
    }
  };

  // ---- edit ----

  const openEdit = (item: AdminAnalysis) => {
    setEditing(item);
    setEditTitle(item.source_label ?? "");
    setEditVerdict(item.verdict);
  };

  const saveEdit = async (event: FormEvent) => {
    event.preventDefault();

    if (!editing) return;

    setSaving(true);

    try {
      const updated = await updateAnalysis(editing.id, {
        source_label: editTitle,
        verdict: editVerdict,
      });

      setItems((list) =>
        list.map((item) => (item.id === updated.id ? updated : item))
      );

      toast.success("Analysis updated.");
      setEditing(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the analysis."));
    } finally {
      setSaving(false);
    }
  };

  // ---- delete ----

  const confirmDelete = async () => {
    if (!deleting) return;

    setDeletingBusy(true);

    try {
      await deleteAnalysis(deleting.id);

      toast.success("Analysis deleted.");
      setDeleting(null);

      if (items.length === 1 && offset > 0) {
        setOffset(Math.max(0, offset - PAGE_SIZE));
      } else {
        setReloadKey((k) => k + 1);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the analysis."));
    } finally {
      setDeletingBusy(false);
    }
  };

  const changeFilter = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setOffset(0);
  };

  // The current verdict may not be one of the standard options
  const verdictChoices = VERDICT_OPTIONS.includes(editVerdict)
    ? VERDICT_OPTIONS
    : [editVerdict, ...VERDICT_OPTIONS];

  return (
    <div className="space-y-6">

      {/* Header */}

      <div>
        <h1 className="text-3xl font-bold text-purple-50">
          Analysis History Management
        </h1>

        <p className="mt-2 text-purple-200/60">
          Every analysis from every user. Total records: {total}
        </p>
      </div>

      {/* Filters */}

      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1 md:max-w-md">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7A806D]"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title or user email"
            className={`${inputClass} pl-11`}
          />
        </div>

        <select
          value={moduleFilter}
          onChange={(event) => changeFilter(setModuleFilter)(event.target.value)}
          className={`${inputClass} md:w-48`}
        >
          <option value="">All modules</option>
          {Object.entries(MODULE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={verdictFilter}
          onChange={(event) => changeFilter(setVerdictFilter)(event.target.value)}
          className={`${inputClass} md:w-48`}
        >
          <option value="">All verdicts</option>
          {VERDICT_OPTIONS.map((value) => (
            <option key={value} value={value} className="capitalize">
              {value}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Table */}

      <div className="overflow-hidden rounded-2xl border border-[#334155] bg-[#0F172A]/70">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-[#334155] text-xs uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Module</th>
                <th className="px-4 py-3">Verdict</th>
                <th className="px-4 py-3">Confidence</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#94A3B8]">
                    Loading analyses...
                  </td>
                </tr>
              )}

              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#94A3B8]">
                    No analyses found.
                  </td>
                </tr>
              )}

              {!loading &&
                items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-[#334155]/60 last:border-0"
                  >
                    <td className="max-w-[240px] px-4 py-3">
                      <p className="truncate font-semibold text-slate-100">
                        {item.source_label || `${moduleLabel(item.module)} analysis`}
                      </p>
                    </td>

                    <td className="px-4 py-3 text-[#94A3B8]">
                      {item.user_email ?? "-"}
                    </td>

                    <td className="px-4 py-3">
                      <Badge tone="purple">{moduleLabel(item.module)}</Badge>
                    </td>

                    <td className="px-4 py-3">
                      <Badge tone={verdictTone(item.verdict)}>
                        {item.verdict}
                      </Badge>
                    </td>

                    <td className="px-4 py-3 text-slate-100">
                      {toPercent(item.confidence)}
                    </td>

                    <td className="px-4 py-3 text-[#94A3B8]">
                      {formatDateTime(item.created_at)}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          title="View details"
                          onClick={() => openView(item)}
                          className={iconButton}
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          type="button"
                          title="Edit"
                          onClick={() => openEdit(item)}
                          className={iconButton}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          title="Delete"
                          onClick={() => setDeleting(item)}
                          className={`${iconButton} hover:!border-red-500/50 hover:!text-red-300`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <Pagination
          offset={offset}
          limit={PAGE_SIZE}
          total={total}
          onChange={setOffset}
        />
      </div>

      {/* View modal */}

      {viewing && (
        <Modal title="Analysis details" onClose={() => setViewing(null)} wide>
          <div className="space-y-4 text-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#94A3B8]">Title</p>
                <p className="mt-1 break-words text-slate-100">
                  {viewing.source_label || "-"}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#94A3B8]">User</p>
                <p className="mt-1 break-all text-slate-100">
                  {viewing.user_email ?? "-"}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#94A3B8]">Module</p>
                <p className="mt-1 text-slate-100">{moduleLabel(viewing.module)}</p>
              </div>

              <div>
                <p className="text-xs text-[#94A3B8]">Verdict</p>
                <div className="mt-1">
                  <Badge tone={verdictTone(viewing.verdict)}>
                    {viewing.verdict}
                  </Badge>
                </div>
              </div>

              <div>
                <p className="text-xs text-[#94A3B8]">Confidence</p>
                <p className="mt-1 text-slate-100">{toPercent(viewing.confidence)}</p>
              </div>

              <div>
                <p className="text-xs text-[#94A3B8]">Date</p>
                <p className="mt-1 text-slate-100">
                  {formatDateTime(viewing.created_at)}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-[#94A3B8]">Record ID</p>
                <p className="mt-1 break-all font-mono text-xs text-[#CBD5E1]">
                  {viewing.id}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs text-[#94A3B8]">Full result</p>

              {viewLoading ? (
                <p className="text-[#94A3B8]">Loading...</p>
              ) : (
                <pre className="max-h-72 overflow-auto rounded-xl border border-[#334155] bg-[#0B172A] p-4 text-xs leading-5 text-[#CBD5E1]">
                  {JSON.stringify(viewing.raw_result ?? {}, null, 2)}
                </pre>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Edit modal */}

      {editing && (
        <Modal title="Edit analysis" onClose={() => setEditing(null)}>
          <form onSubmit={saveEdit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#94A3B8]">
                Title
              </label>

              <input
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
                maxLength={255}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#94A3B8]">
                Verdict
              </label>

              <select
                value={editVerdict}
                onChange={(event) => setEditVerdict(event.target.value)}
                className={`${inputClass} capitalize`}
              >
                {verdictChoices.map((value) => (
                  <option key={value} value={value} className="capitalize">
                    {value}
                  </option>
                ))}
              </select>

              <p className="mt-2 text-xs text-[#94A3B8]">
                Use this to correct a wrong result. The detector's original
                data is kept.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-[#334155] px-4 py-2.5 text-sm text-[#94A3B8] transition hover:text-slate-100"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A78BFA] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirmation */}

      {deleting && (
        <Modal title="Delete analysis?" onClose={() => setDeleting(null)}>
          <p className="text-sm leading-6 text-[#CBD5E1]">
            This permanently deletes this {moduleLabel(deleting.module)} analysis
            from{" "}
            <span className="font-semibold text-slate-100">
              {deleting.user_email ?? "this user"}
            </span>
            , including any stored file. This cannot be undone.
          </p>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDeleting(null)}
              className="rounded-xl border border-[#334155] px-4 py-2.5 text-sm text-[#94A3B8] transition hover:text-slate-100"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={deletingBusy}
              onClick={confirmDelete}
              className="rounded-xl bg-red-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-60"
            >
              {deletingBusy ? "Deleting..." : "Delete analysis"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminAnalyses;