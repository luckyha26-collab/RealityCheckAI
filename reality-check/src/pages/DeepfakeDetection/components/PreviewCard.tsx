import { ImageIcon, Video, Mic } from "lucide-react";
import type { DetectionType } from "../types";

interface PreviewCardProps {
  file: File | null;
  detectionType: DetectionType;
}

const PreviewCard = ({
  file,
  detectionType,
}: PreviewCardProps) => {
  if (!file) {
    return (
      <div className="mt-6 flex h-56 items-center justify-center rounded-2xl border border-dashed border-[#334155] bg-[#111C33]/40">
        <div className="text-center text-[#94A3B8]">
          {detectionType === "image" && (
            <ImageIcon size={40} className="mx-auto mb-3" />
          )}

          {detectionType === "video" && (
            <Video size={40} className="mx-auto mb-3" />
          )}

          {detectionType === "audio" && (
            <Mic size={40} className="mx-auto mb-3" />
          )}

          <p>No preview available</p>
        </div>
      </div>
    );
  }

  const preview = URL.createObjectURL(file);

  if (detectionType === "image") {
    return (
      <img
        src={preview}
        alt="preview"
        className="mt-6 h-56 w-full rounded-2xl object-cover"
      />
    );
  }

  if (detectionType === "video") {
    return (
      <video
        controls
        className="mt-6 h-56 w-full rounded-2xl"
      >
        <source src={preview} />
      </video>
    );
  }

  return (
    <audio
      controls
      className="mt-6 w-full"
    >
      <source src={preview} />
    </audio>
  );
};

export default PreviewCard;























