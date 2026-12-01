import { useEffect, useMemo, useState } from "react";
import {
  fetchHistory,
  fetchHistoryMedia,
} from "../../services/Historyservice";
import type {
  HistoryItem,
  ModuleType,
  StatusType,
} from "../../services/Historyservice";
import {
  Search,
  X,
  ChevronRight,
  Clock3,
  ShieldCheck,
  ShieldAlert,
  Newspaper,
  Link2,
  Mail,
  BriefcaseBusiness,
  Image,
  Video,
  Mic,
  ScanSearch,
  History as HistoryIcon,
  Filter,
  FileText,
  ExternalLink,
} from "lucide-react";

/* ================================
   PURPLE THEME MODULE CONFIG
================================ */

const moduleConfig = {
  "News Detection": {
    icon: Newspaper,
    color: "text-[#A78BFA]",
    bg: "bg-[#8B5CF6]/10",
    border: "border-[#8B5CF6]/30",
  },

  "URL Detection": {
    icon: Link2,
    color: "text-[#C4B5FD]",
    bg: "bg-[#A78BFA]/10",
    border: "border-[#A78BFA]/30",
  },

  "Email Detection": {
    icon: Mail,
    color: "text-[#A78BFA]",
    bg: "bg-[#8B5CF6]/10",
    border: "border-[#8B5CF6]/30",
  },

  "Fake Jobs": {
    icon: BriefcaseBusiness,
    color: "text-[#C084FC]",
    bg: "bg-[#C084FC]/10",
    border: "border-[#C084FC]/30",
  },

  "Deepfake Detection": {
    icon: ScanSearch,
    color: "text-[#D8B4FE]",
    bg: "bg-[#D8B4FE]/10",
    border: "border-[#D8B4FE]/30",
  },
};

/* ================================
   STATUS STYLES
================================ */

const getStatusStyle = (status: StatusType) => {
  switch (status) {
    case "Fake":
      return {
        text: "text-red-400",
        bg: "bg-red-500/10",
        border: "border-red-500/30",
        icon: ShieldAlert,
      };

    case "Real":
      return {
        text: "text-emerald-400",
        bg: "bg-emerald-500/10",
        border: "border-emerald-500/30",
        icon: ShieldCheck,
      };

    case "Suspicious":
      return {
        text: "text-yellow-400",
        bg: "bg-yellow-500/10",
        border: "border-yellow-500/30",
        icon: ShieldAlert,
      };

    default:
      return {
        text: "text-[#C4B5FD]",
        bg: "bg-[#8B5CF6]/10",
        border: "border-[#8B5CF6]/30",
        icon: ShieldAlert,
      };
  }
};

/* ================================
   DETECTION ICON
================================ */

const getDetectionIcon = (
  type?: "image" | "video" | "audio"
) => {
  if (type === "image") return Image;
  if (type === "video") return Video;
  if (type === "audio") return Mic;

  return FileText;
};

/* ================================
   STORED FILE (image / video / audio)
================================ */

const HistoryMedia = ({ item }: { item: HistoryItem }) => {
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!item.hasMedia) return;

    let cancelled = false;
    let objectUrl: string | null = null;

    setMediaUrl(null);
    setFailed(false);

    fetchHistoryMedia(item.id)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }

        objectUrl = url;
        setMediaUrl(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;

      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item.id, item.hasMedia]);

  if (!item.hasMedia) return null;

  if (failed) {
    return (
      <p className="mt-3 text-sm text-[#8E7AAE]">
        The original file is no longer available.
      </p>
    );
  }

  if (!mediaUrl) {
    return (
      <p className="mt-3 text-sm text-[#8E7AAE]">Loading file...</p>
    );
  }

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-[#33214F] bg-[#1A102E] p-3">

      {item.detectionType === "image" && (
        <img
          src={mediaUrl}
          alt={item.title}
          className="max-h-80 w-full rounded-lg object-contain"
        />
      )}

      {item.detectionType === "video" && (
        <video
          src={mediaUrl}
          controls
          className="max-h-80 w-full rounded-lg"
        />
      )}

      {item.detectionType === "audio" && (
        <audio src={mediaUrl} controls className="w-full" />
      )}

    </div>
  );
};

/* ================================
   COMPONENT
================================ */

const History = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchHistory()
      .then((items) => {
        if (!cancelled) setHistory(items);
      })
      .catch((err) => {
        console.error("Failed to load history:", err);
        if (!cancelled) {
          setLoadError("Could not load your history. Please try again.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const [search, setSearch] = useState("");

  const [selectedModule, setSelectedModule] =
    useState<ModuleType | "All">("All");

  const [selectedItem, setSelectedItem] =
    useState<HistoryItem | null>(null);

  const [statusFilter, setStatusFilter] =
    useState<StatusType | "All">("All");

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchesModule =
        selectedModule === "All" ||
        item.module === selectedModule;

      const matchesStatus =
        statusFilter === "All" ||
        item.status === statusFilter;

      const query = search.toLowerCase();

      const matchesSearch =
        item.title.toLowerCase().includes(query) ||
        item.input.toLowerCase().includes(query) ||
        item.module.toLowerCase().includes(query);

      return (
        matchesModule &&
        matchesStatus &&
        matchesSearch
      );
    });
  }, [
    history,
    search,
    selectedModule,
    statusFilter,
  ]);

  const totalFake = history.filter(
    (item) => item.status === "Fake"
  ).length;

  const totalSuspicious = history.filter(
    (item) => item.status === "Suspicious"
  ).length;

  const totalReal = history.filter(
    (item) => item.status === "Real"
  ).length;

  return (
    <div className="min-h-full text-[#F5F3FF]">

      {/* HEADER */}

      <div className="mb-8 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">

        <div>
          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-[#8B5CF6]/15 p-3">
              <HistoryIcon
                className="text-[#A78BFA]"
                size={26}
              />
            </div>

            <div>
              <h1 className="text-3xl font-bold text-[#F5F3FF]">
                Detection History
              </h1>

              <p className="mt-1 text-[#B9A7D9]">
                View and manage your previous Reality Check analyses.
              </p>
            </div>

          </div>
        </div>

        <div className="text-sm text-[#B9A7D9]">
          Total Records:{" "}

          <span className="font-semibold text-[#F5F3FF]">
            {history.length}
          </span>
        </div>

      </div>

      {loading && (
        <p className="mb-6 text-sm text-[#B9A7D9]">
          Loading your history...
        </p>
      )}

      {loadError && (
        <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
          {loadError}
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-2xl border border-[#33214F] bg-[#120B22] p-5">

          <p className="text-sm text-[#B9A7D9]">
            Total Analyses
          </p>

          <p className="mt-2 text-3xl font-bold text-[#F5F3FF]">
            {history.length}
          </p>

          <p className="mt-2 text-xs text-[#8E7AAE]">
            Across all modules
          </p>

        </div>

        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-5">

          <p className="text-sm text-red-300">
            Fake Detected
          </p>

          <p className="mt-2 text-3xl font-bold text-red-400">
            {totalFake}
          </p>

          <p className="mt-2 text-xs text-red-300/70">
            High-risk detections
          </p>

        </div>

        <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/5 p-5">

          <p className="text-sm text-yellow-300">
            Suspicious
          </p>

          <p className="mt-2 text-3xl font-bold text-yellow-400">
            {totalSuspicious}
          </p>

          <p className="mt-2 text-xs text-yellow-300/70">
            Requires verification
          </p>

        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">

          <p className="text-sm text-emerald-300">
            Real / Safe
          </p>

          <p className="mt-2 text-3xl font-bold text-emerald-400">
            {totalReal}
          </p>

          <p className="mt-2 text-xs text-emerald-300/70">
            Verified results
          </p>

        </div>

      </div>

      {/* MODULES */}

      <div className="mb-8">

        <div className="mb-4">

          <h2 className="text-xl font-semibold text-[#F5F3FF]">
            Browse by Module
          </h2>

          <p className="mt-1 text-sm text-[#B9A7D9]">
            Select a module to view its detection history.
          </p>

        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">

          <button
            onClick={() => setSelectedModule("All")}
            className={`rounded-2xl border p-4 text-left transition ${
              selectedModule === "All"
                ? "border-[#8B5CF6] bg-[#8B5CF6]/15"
                : "border-[#33214F] bg-[#120B22] hover:border-[#8B5CF6]/50"
            }`}
          >

            <div className="flex items-center justify-between">

              <div className="rounded-xl bg-[#211238] p-2">
                <ScanSearch
                  size={20}
                  className="text-[#A78BFA]"
                />
              </div>

              <span className="text-xl font-bold text-[#F5F3FF]">
                {history.length}
              </span>

            </div>

            <p className="mt-4 font-medium text-[#F5F3FF]">
              All Modules
            </p>

          </button>

          {(Object.keys(moduleConfig) as ModuleType[]).map(
            (module) => {
              const config = moduleConfig[module];
              const Icon = config.icon;

              const count = history.filter(
                (item) => item.module === module
              ).length;

              const active =
                selectedModule === module;

              return (
                <button
                  key={module}
                  onClick={() =>
                    setSelectedModule(module)
                  }
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? `${config.border} ${config.bg}`
                      : "border-[#33214F] bg-[#120B22] hover:border-[#8B5CF6]/50"
                  }`}
                >

                  <div className="flex items-center justify-between">

                    <div
                      className={`rounded-xl ${config.bg} p-2`}
                    >
                      <Icon
                        size={20}
                        className={config.color}
                      />
                    </div>

                    <span className="text-xl font-bold text-[#F5F3FF]">
                      {count}
                    </span>

                  </div>

                  <p className="mt-4 text-sm font-medium text-[#F5F3FF]">
                    {module}
                  </p>

                </button>
              );
            }
          )}

        </div>

      </div>

      {/* SEARCH AND FILTER */}

      <div className="mb-6 flex flex-col gap-4 lg:flex-row">

        <div className="relative flex-1">

          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8E7AAE]"
          />

          <input
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search history..."
            className="w-full rounded-xl border border-[#33214F] bg-[#120B22] py-3 pl-12 pr-4 text-[#F5F3FF] outline-none transition placeholder:text-[#8E7AAE] focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20"
          />

        </div>

        <div className="flex items-center gap-2">

          <div className="flex items-center gap-2 text-[#B9A7D9]">
            <Filter size={18} />
          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as StatusType | "All"
              )
            }
            className="rounded-xl border border-[#33214F] bg-[#120B22] px-4 py-3 text-sm text-[#F5F3FF] outline-none focus:border-[#8B5CF6]"
          >

            <option value="All">
              All Status
            </option>

            <option value="Fake">
              Fake
            </option>

            <option value="Suspicious">
              Suspicious
            </option>

            <option value="Real">
              Real
            </option>

            <option value="Unknown">
              Unknown
            </option>

          </select>

        </div>

      </div>

      {/* HISTORY LIST */}

      <div className="overflow-hidden rounded-2xl border border-[#33214F] bg-[#120B22]">

        <div className="border-b border-[#33214F] px-6 py-5">

          <h2 className="font-semibold text-[#F5F3FF]">
            Analysis Records
          </h2>

          <p className="mt-1 text-sm text-[#B9A7D9]">
            {filteredHistory.length} result
            {filteredHistory.length !== 1 ? "s" : ""} found
          </p>

        </div>

        {filteredHistory.length === 0 ? (

          <div className="py-16 text-center">

            <Search
              size={42}
              className="mx-auto text-[#8E7AAE]"
            />

            <h3 className="mt-4 text-lg font-semibold text-[#F5F3FF]">
              No history found
            </h3>

            <p className="mt-2 text-sm text-[#B9A7D9]">
              Try changing your search or filters.
            </p>

          </div>

        ) : (

          <div className="divide-y divide-[#33214F]">

            {filteredHistory.map((item) => {

              const module =
                moduleConfig[item.module];

              const ModuleIcon =
                module.icon;

              const status =
                getStatusStyle(item.status);

              const StatusIcon =
                status.icon;

              const DetectionIcon =
                getDetectionIcon(
                  item.detectionType
                );

              return (

                <button
                  key={item.id}
                  onClick={() =>
                    setSelectedItem(item)
                  }
                  className="group flex w-full items-center gap-4 px-4 py-5 text-left transition hover:bg-[#211238]/60 sm:px-6"
                >

                  {/* MODULE ICON */}

                  <div
                    className={`hidden rounded-xl ${module.bg} p-3 sm:block`}
                  >

                    <ModuleIcon
                      size={22}
                      className={module.color}
                    />

                  </div>

                  {/* CONTENT */}

                  <div className="min-w-0 flex-1">

                    <div className="flex flex-wrap items-center gap-2">

                      <h3 className="truncate font-semibold text-[#F5F3FF]">
                        {item.title}
                      </h3>

                      {item.detectionType && (

                        <div className="flex items-center gap-1 rounded-lg bg-[#211238] px-2 py-1 text-xs capitalize text-[#B9A7D9]">

                          <DetectionIcon size={13} />

                          {item.detectionType}

                        </div>

                      )}

                    </div>

                    <p className="mt-1 line-clamp-1 text-sm text-[#B9A7D9]">
                      {item.input}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#8E7AAE]">

                      <span>
                        {item.module}
                      </span>

                      <span className="flex items-center gap-1">

                        <Clock3 size={13} />

                        {item.date} • {item.time}

                      </span>

                      {item.provider && (

                        <span>
                          {item.provider}
                        </span>

                      )}

                    </div>

                  </div>

                  {/* STATUS */}

                  <div className="flex items-center gap-3">

                    <div className="hidden text-right sm:block">

                      <div
                        className={`flex items-center justify-end gap-1 font-semibold ${status.text}`}
                      >

                        <StatusIcon size={15} />

                        {item.status}

                      </div>

                      <p className="mt-1 text-xs text-[#B9A7D9]">
                        {item.confidence.toFixed(1)}%
                        confidence
                      </p>

                    </div>

                    <ChevronRight
                      size={20}
                      className="text-[#8E7AAE] transition group-hover:translate-x-1 group-hover:text-[#F5F3FF]"
                    />

                  </div>

                </button>

              );

            })}

          </div>

        )}

      </div>

      {/* DETAILS MODAL */}

      {selectedItem && (() => {

        const status =
          getStatusStyle(selectedItem.status);

        const StatusIcon =
          status.icon;

        const module =
          moduleConfig[selectedItem.module];

        const ModuleIcon =
          module.icon;

        const DetectionIcon =
          getDetectionIcon(
            selectedItem.detectionType
          );

        return (

          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm md:items-center md:p-6">

            {/* PURPLE MODAL */}

            <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-[#33214F] bg-[#120B22] text-[#F5F3FF] shadow-2xl md:rounded-3xl">

              {/* MODAL HEADER */}

              <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[#33214F] bg-[#120B22]/95 p-5 backdrop-blur md:p-6">

                <div className="flex min-w-0 items-center gap-4">

                  <div
                    className={`rounded-2xl ${module.bg} p-3`}
                  >

                    <ModuleIcon
                      className={module.color}
                      size={24}
                    />

                  </div>

                  <div className="min-w-0">

                    <p className="text-sm text-[#B9A7D9]">
                      {selectedItem.module}
                    </p>

                    <h2 className="mt-1 truncate text-xl font-bold text-[#F5F3FF] md:text-2xl">
                      {selectedItem.title}
                    </h2>

                  </div>

                </div>

                <button
                  onClick={() =>
                    setSelectedItem(null)
                  }
                  className="rounded-xl p-2 text-[#B9A7D9] transition hover:bg-[#211238] hover:text-[#F5F3FF]"
                >
                  <X size={22} />
                </button>

              </div>

              <div className="p-5 md:p-6">

                {/* RESULT HERO */}

                <div
                  className={`rounded-2xl border ${status.border} ${status.bg} p-5`}
                >

                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

                    <div>

                      <p className="text-sm text-[#B9A7D9]">
                        Detection Result
                      </p>

                      <div
                        className={`mt-2 flex items-center gap-2 text-3xl font-bold ${status.text}`}
                      >

                        <StatusIcon size={30} />

                        {selectedItem.status}

                      </div>

                    </div>

                    <div className="sm:text-right">

                      <p className="text-sm text-[#B9A7D9]">
                        Confidence
                      </p>

                      <p className="mt-1 text-3xl font-bold text-[#F5F3FF]">
                        {selectedItem.confidence.toFixed(2)}%
                      </p>

                    </div>

                  </div>

                </div>

                {/* PROBABILITIES */}

                {(selectedItem.fakeProbability !== undefined ||
                  selectedItem.realProbability !== undefined) && (

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">

                    <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-5">

                      <p className="text-sm text-red-300">
                        Fake / AI Probability
                      </p>

                      <p className="mt-2 text-2xl font-bold text-red-400">

                        {(
                          selectedItem.fakeProbability ?? 0
                        ).toFixed(2)}
                        %

                      </p>

                    </div>

                    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">

                      <p className="text-sm text-emerald-300">
                        Real / Human Probability
                      </p>

                      <p className="mt-2 text-2xl font-bold text-emerald-400">

                        {(
                          selectedItem.realProbability ?? 0
                        ).toFixed(2)}
                        %

                      </p>

                    </div>

                  </div>

                )}

                {/* ANALYSIS INFO */}

                <div className="mt-6">

                  <h3 className="text-lg font-semibold text-[#F5F3FF]">
                    Analysis Details
                  </h3>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">

                    <div className="rounded-xl border border-[#33214F] bg-[#1A102E] p-4">

                      <p className="text-xs uppercase tracking-wider text-[#8E7AAE]">
                        Module
                      </p>

                      <p className="mt-2 font-medium text-[#F5F3FF]">
                        {selectedItem.module}
                      </p>

                    </div>

                    {selectedItem.detectionType && (

                      <div className="rounded-xl border border-[#33214F] bg-[#1A102E] p-4">

                        <p className="text-xs uppercase tracking-wider text-[#8E7AAE]">
                          Detection Type
                        </p>

                        <div className="mt-2 flex items-center gap-2 font-medium capitalize text-[#F5F3FF]">

                          <DetectionIcon
                            size={18}
                            className={module.color}
                          />

                          {selectedItem.detectionType}

                        </div>

                      </div>

                    )}

                    {selectedItem.provider && (

                      <div className="rounded-xl border border-[#33214F] bg-[#1A102E] p-4">

                        <p className="text-xs uppercase tracking-wider text-[#8E7AAE]">
                          Provider
                        </p>

                        <p className="mt-2 font-medium text-[#F5F3FF]">
                          {selectedItem.provider}
                        </p>

                      </div>

                    )}

                    {selectedItem.processingTime !== undefined && (

                      <div className="rounded-xl border border-[#33214F] bg-[#1A102E] p-4">

                        <p className="text-xs uppercase tracking-wider text-[#8E7AAE]">
                          Processing Time
                        </p>

                        <p className="mt-2 font-medium text-[#F5F3FF]">

                          {(
                            selectedItem.processingTime / 1000
                          ).toFixed(2)}
                          s

                        </p>

                      </div>

                    )}

                    <div className="rounded-xl border border-[#33214F] bg-[#1A102E] p-4">

                      <p className="text-xs uppercase tracking-wider text-[#8E7AAE]">
                        Analyzed
                      </p>

                      <p className="mt-2 font-medium text-[#F5F3FF]">
                        {selectedItem.date} • {selectedItem.time}
                      </p>

                    </div>

                  </div>

                </div>

                {/* INPUT */}

                <div className="mt-6">

                  <h3 className="text-lg font-semibold text-[#F5F3FF]">
                    Analyzed Content
                  </h3>

                  <div className="mt-3 rounded-xl border border-[#33214F] bg-[#1A102E] p-4">

                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-[#B9A7D9]">
                      {selectedItem.input}
                    </p>

                  </div>

                  <HistoryMedia item={selectedItem} />

                </div>

                {/* FEEDBACK */}

                {selectedItem.feedback && (

                  <div className="mt-6">

                    <h3 className="text-lg font-semibold text-[#F5F3FF]">
                      Detection Feedback
                    </h3>

                    <div className="mt-3 rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 p-4">

                      <p className="text-sm leading-6 text-[#C4B5FD]">
                        {selectedItem.feedback}
                      </p>

                    </div>

                  </div>

                )}

                {/* FINDINGS */}

                {selectedItem.findings &&
                  selectedItem.findings.length > 0 && (

                    <div className="mt-6">

                      <h3 className="text-lg font-semibold text-[#F5F3FF]">
                        Detailed Findings
                      </h3>

                      <div className="mt-3 space-y-3">

                        {selectedItem.findings.map(
                          (finding, index) => (

                            <div
                              key={`${finding}-${index}`}
                              className="flex items-start gap-3 rounded-xl border border-[#33214F] bg-[#1A102E] p-4"
                            >

                              <div className="mt-0.5 rounded-full bg-[#8B5CF6]/15 p-1">

                                <ShieldCheck
                                  size={15}
                                  className="text-[#A78BFA]"
                                />

                              </div>

                              <p className="text-sm text-[#B9A7D9]">
                                {finding}
                              </p>

                            </div>

                          )
                        )}

                      </div>

                    </div>

                  )}

                {/* FOOTER */}

                <div className="mt-8 flex flex-col gap-3 border-t border-[#33214F] pt-5 sm:flex-row sm:justify-end">

                  <button
                    onClick={() =>
                      setSelectedItem(null)
                    }
                    className="rounded-xl border border-[#33214F] px-5 py-3 font-medium text-[#B9A7D9] transition hover:bg-[#211238] hover:text-[#F5F3FF]"
                  >
                    Close
                  </button>

                  <button
                    onClick={() =>
                      navigator.clipboard.writeText(
                        JSON.stringify(
                          selectedItem,
                          null,
                          2
                        )
                      )
                    }
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#8B5CF6] px-5 py-3 font-medium text-white transition hover:bg-[#7C3AED]"
                  >

                    <ExternalLink size={18} />

                    Copy Result

                  </button>

                </div>

              </div>

            </div>

          </div>

        );

      })()}

    </div>
  );
};

export default History;