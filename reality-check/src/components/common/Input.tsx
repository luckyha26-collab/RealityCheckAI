import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = ({
  label,
  error,
  className = "",
  ...props
}: InputProps) => {
  return (
    <div className="w-full">
      {label && (
        <label className="mb-2 block text-sm font-medium text-[#94A3B8]">
          {label}
        </label>
      )}

      <input
        className={`
          w-full
          rounded-2xl
          border
          border-[#334155]
          bg-[#0F172A]/70
          px-4
          py-3
          text-slate-100
          placeholder:text-[#7A806D]
          outline-none
          transition-all
          duration-300
          focus:border-[#8B5CF6]
          focus:ring-2
          focus:ring-[#8B5CF6]/20
          ${className}
        `}
        {...props}
      />

      {error && (
        <p className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;























