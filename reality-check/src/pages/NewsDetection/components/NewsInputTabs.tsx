import { FileText, Link2, FileUp } from "lucide-react";

export type NewsInputType = "text" | "url" | "pdf";

interface Props {
  selected: NewsInputType;
  onChange: (type: NewsInputType) => void;
}

const tabs: { id: NewsInputType; label: string; icon: typeof FileText }[] = [
  {
    id: "text",
    label: "Paste Text",
    icon: FileText,
  },
  {
    id: "url",
    label: "Article URL",
    icon: Link2,
  },
  {
    id: "pdf",
    label: "Upload PDF",
    icon: FileUp,
  },
];

const NewsInputTabs = ({ selected, onChange }: Props) => {
  return (
    <div className="mb-6 flex rounded-2xl border border-[#334155] bg-[#0F172A] p-2">

      {tabs.map((tab) => {

        const Icon = tab.icon;

        const active = selected === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`
              flex-1
              rounded-xl
              py-3
              transition-all
              duration-300
              ${
                active
                  ? "bg-[#8B5CF6] text-slate-100 shadow-lg"
                  : "text-[#94A3B8] hover:bg-[#111C33]"
              }
            `}
          >
            <div className="flex items-center justify-center gap-2 text-sm">
              <Icon size={18} />
              {tab.label}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default NewsInputTabs;
