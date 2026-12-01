import type { ReactNode } from "react";

interface SectionTitleProps {
  badge?: string;
  title: string;
  subtitle?: string;
  center?: boolean;
  action?: ReactNode;
}

const SectionTitle = ({
  badge,
  title,
  subtitle,
  center = false,
  action,
}: SectionTitleProps) => {
  return (
    <div
      className={`mb-12 flex flex-col ${
        center ? "items-center text-center" : "items-start"
      }`}
    >
      {badge && (
        <span className="mb-4 rounded-full border border-[#8B5CF6]/30 bg-[#A78BFA]/10 px-4 py-2 text-sm font-medium text-[#A78BFA]">
          {badge}
        </span>
      )}

      <div className="flex w-full items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-100 md:text-4xl">
            {title}
          </h2>

          {subtitle && (
            <p className="mt-3 max-w-2xl text-[#94A3B8]">
              {subtitle}
            </p>
          )}
        </div>

        {action && <div>{action}</div>}
      </div>
    </div>
  );
};

export default SectionTitle;























