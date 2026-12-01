interface BadgeProps {
  status: "safe" | "suspicious" | "dangerous" | "deepfake";
}

const Badge = ({ status }: BadgeProps) => {
  const styles = {
    safe: "bg-green-500/20 text-green-400 border-green-500/30",
    suspicious: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    dangerous: "bg-red-500/20 text-red-400 border-red-500/30",
    deepfake: "bg-[#A78BFA]/20 text-[#A78BFA] border-[#8B5CF6]/30",
  };

  const labels = {
    safe: "Safe",
    suspicious: "Suspicious",
    dangerous: "Dangerous",
    deepfake: "Deepfake",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
};

export default Badge;























