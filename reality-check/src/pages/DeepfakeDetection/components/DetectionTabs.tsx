import { ImageIcon, Video, Mic } from "lucide-react";
import type { DetectionType } from "../types";

interface Props {
  selected: DetectionType;
  onChange: (type: DetectionType) => void;
}

const tabs = [
  {
    id: "image",
    label: "Image",
    icon: ImageIcon,
  },
  {
    id: "video",
    label: "Video",
    icon: Video,
  },
  {
    id: "audio",
    label: "Audio",
    icon: Mic,
  },
];

const DetectionTabs = ({
  selected,
  onChange,
}: Props) => {
  return (
    <div className="mb-8 flex rounded-2xl border border-[#334155] bg-[#0F172A] p-2">

      {tabs.map((tab) => {

        const Icon = tab.icon;

        const active = selected === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() =>
              onChange(tab.id as DetectionType)
            }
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
            <div className="flex items-center justify-center gap-2">

              <Icon size={20} />

              {tab.label}

            </div>
          </button>
        );
      })}
    </div>
  );
};

export default DetectionTabs;























