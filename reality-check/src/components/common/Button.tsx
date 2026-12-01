import type { ButtonHTMLAttributes } from "react";
import clsx from "clsx";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger";
  loading?: boolean;
}

const Button = ({
  children,
  variant = "primary",
  loading = false,
  className,
  ...props
}: ButtonProps) => {
  return (
    <button
      className={clsx(
        "rounded-xl px-6 py-3 font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] disabled:cursor-not-allowed disabled:opacity-50",

        variant === "primary" &&
          "bg-[#8B5CF6] text-slate-100 hover:bg-[#7C3AED]",

        variant === "secondary" &&
          "bg-[#1E293B] text-slate-100 hover:bg-[#334155]",

        variant === "outline" &&
          "border border-[#334155] text-slate-100 hover:border-[#8B5CF6] hover:bg-[#111C33]",

        variant === "danger" &&
          "bg-red-600 text-slate-100 hover:bg-red-700",

        className
      )}
      {...props}
    >
      {loading ? "Loading..." : children}
    </button>
  );
};

export default Button;























