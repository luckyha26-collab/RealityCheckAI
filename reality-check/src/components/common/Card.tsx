import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  className?: string;
}

const Card = ({
  children,
  title,
  subtitle,
  className = "",
}: CardProps) => {
  return (
    <div
      className={`
        rounded-3xl
        border
        border-[#334155]
        bg-[#0F172A]/60
        backdrop-blur-xl
        shadow-lg
        transition-all
        duration-300
        hover:border-violet-400/60
        hover:shadow-[0_0_35px_rgba(168,85,247,0.2)]
        ${className}
      `}
    >
      {(title || subtitle) && (
        <div className="border-b border-[#334155] px-6 py-5">
          {title && (
            <h2 className="text-xl font-bold text-slate-100">
              {title}
            </h2>
          )}

          {subtitle && (
            <p className="mt-1 text-sm text-[#94A3B8]">
              {subtitle}
            </p>
          )}
        </div>
      )}

      <div className="p-6">{children}</div>
    </div>
  );
};

export default Card;























