interface Props {
  file: File;
}

const FileInfo = ({ file }: Props) => {
  return (
    <div className="mt-6 rounded-2xl border border-[#334155] bg-[#111C33]/50 p-4">
      <h3 className="mb-4 text-lg font-semibold text-slate-100">
        File Information
      </h3>

      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-[#94A3B8]">Name</span>

          <span className="text-slate-100">
            {file.name}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-[#94A3B8]">Type</span>

          <span className="text-slate-100">
            {file.type}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-[#94A3B8]">Size</span>

          <span className="text-slate-100">
            {(file.size / 1024 / 1024).toFixed(2)} MB
          </span>
        </div>
      </div>
    </div>
  );
};

export default FileInfo;























