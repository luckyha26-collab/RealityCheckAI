import { ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";

const PageHeader = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mb-6"
    >
      <div className="flex items-center gap-4">

        <div className="rounded-2xl bg-[#A78BFA]/15 p-4">
          <ShieldCheck
            size={30}
            className="text-[#A78BFA]"
          />
        </div>

        <div>

          <h1 className="text-3xl font-bold text-slate-100">
            Deepfake Detection
          </h1>

          <p className="mt-1 text-[#94A3B8]">
            Upload an image, video or audio file to detect AI-generated
            or manipulated content.
          </p>

        </div>

      </div>
    </motion.div>
  );
};

export default PageHeader;























