import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import {
  UploadCloud,
  ImageIcon,
  Video,
  Mic,
  Trash2,
} from "lucide-react";

import type { DetectionType } from "../types";
import PreviewCard from "./PreviewCard";
import FileInfo from "./FileInfo";

interface UploadPanelProps {
  detectionType: DetectionType;
  file: File | null;
  setFile: (file: File | null) => void;
  onAnalyze: () => void;
  loading: boolean;
}

const uploadInfo = {
  image: {
    title: "Upload Image",
    formats: "PNG • JPG • JPEG",
    maxSize: "10 MB",
    accept: {
      "image/png": [],
      "image/jpeg": [],
      "image/jpg": [],
    },
    icon: ImageIcon,
    color: "text-[#A78BFA]",
  },

  video: {
    title: "Upload Video",
    formats: "MP4 • MOV • AVI",
    maxSize: "100 MB",
    accept: {
      "video/mp4": [],
      "video/quicktime": [],
      "video/x-msvideo": [],
    },
    icon: Video,
    color: "text-[#A78BFA]",
  },

  audio: {
    title: "Upload Audio",
    formats: "MP3 • WAV",
    maxSize: "25 MB",
    accept: {
      "audio/mpeg": [],
      "audio/wav": [],
    },
    icon: Mic,
    color: "text-green-400",
  },
};

const UploadPanel = ({
  detectionType,
  file,
  setFile,
  onAnalyze,
  loading,
}: UploadPanelProps) => {
  const current = uploadInfo[detectionType];

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        setFile(acceptedFiles[0]);
      }
    },
    [setFile]
  );

  const { getRootProps, getInputProps, isDragActive } =
    useDropzone({
      onDrop,
      multiple: false,
      accept: current.accept,
    });

  const Icon = current.icon;

  return (
    <div className="rounded-3xl border border-[#334155] bg-[#0F172A] p-8 shadow-xl">

      {/* Header */}

      <h2 className="text-2xl font-bold text-slate-100">
        {current.title}
      </h2>

      <p className="mt-2 text-[#94A3B8]">
        Supported: {current.formats}
      </p>

      {/* Upload Box */}

      <div
        {...getRootProps()}
        className={`mt-6 flex h-72 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-300 ${
          isDragActive
            ? "border-[#8B5CF6] bg-[#A78BFA]/10"
            : "border-[#334155] hover:border-[#8B5CF6] hover:bg-[#111C33]/40"
        }`}
      >
        <input {...getInputProps()} />

        <Icon
          size={60}
          className={current.color}
        />

        <UploadCloud
          size={34}
          className="mt-4 text-[#94A3B8]"
        />

        <h3 className="mt-4 text-xl font-semibold text-slate-100">
          {isDragActive
            ? "Drop your file here"
            : "Drag & Drop or Click to Browse"}
        </h3>

        <p className="mt-2 text-[#94A3B8]">
          Maximum File Size: {current.maxSize}
        </p>
      </div>

      {/* Preview */}

      {file && (
        <>
          <PreviewCard
            file={file}
            detectionType={detectionType}
          />

          <FileInfo file={file} />

          {/* Remove Button */}

          <button
            onClick={() => setFile(null)}
            className="mt-4 flex items-center gap-2 text-red-400 transition hover:text-red-300"
          >
            <Trash2 size={18} />
            Remove File
          </button>
        </>
      )}

      {/* Analyze Button */}

      <button
        onClick={onAnalyze}
        disabled={!file || loading}
        className="mt-8 w-full rounded-2xl bg-[#8B5CF6] py-4 text-lg font-semibold text-slate-100 transition hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:bg-[#1E293B]"
      >
        {loading
          ? "Analyzing..."
          : `Analyze ${detectionType}`}
      </button>

    </div>
  );
};

export default UploadPanel;























