import { useEffect, useState } from "react";
import {
  Bell,
  Shield,
  SlidersHorizontal,
  Lock,
  Mail,
  Save,
  RotateCcw,
} from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

type SettingsData = {
  emailNotifications: boolean;
  resultNotifications: boolean;
  securityNotifications: boolean;
  autoSaveResults: boolean;
  detectionDetails: boolean;
  twoFactor: boolean;
};

const SETTINGS_STORAGE_KEY = "reality_check_settings";

const DEFAULT_SETTINGS: SettingsData = {
  emailNotifications: true,
  resultNotifications: true,
  securityNotifications: true,
  autoSaveResults: true,
  detectionDetails: true,
  twoFactor: false,
};

const Settings = () => {
  const [emailNotifications, setEmailNotifications] = useState(
    DEFAULT_SETTINGS.emailNotifications
  );

  const [resultNotifications, setResultNotifications] = useState(
    DEFAULT_SETTINGS.resultNotifications
  );

  const [securityNotifications, setSecurityNotifications] = useState(
    DEFAULT_SETTINGS.securityNotifications
  );

  const [autoSaveResults, setAutoSaveResults] = useState(
    DEFAULT_SETTINGS.autoSaveResults
  );

  const [detectionDetails, setDetectionDetails] = useState(
    DEFAULT_SETTINGS.detectionDetails
  );

  const [twoFactor, setTwoFactor] = useState(
    DEFAULT_SETTINGS.twoFactor
  );

  const [isSaving, setIsSaving] = useState(false);

  /*
   * Load saved settings when page opens.
   */
  useEffect(() => {
    const savedSettings = localStorage.getItem(
      SETTINGS_STORAGE_KEY
    );

    if (!savedSettings) {
      return;
    }

    try {
      const settings: Partial<SettingsData> =
        JSON.parse(savedSettings);

      setEmailNotifications(
        settings.emailNotifications ??
          DEFAULT_SETTINGS.emailNotifications
      );

      setResultNotifications(
        settings.resultNotifications ??
          DEFAULT_SETTINGS.resultNotifications
      );

      setSecurityNotifications(
        settings.securityNotifications ??
          DEFAULT_SETTINGS.securityNotifications
      );

      setAutoSaveResults(
        settings.autoSaveResults ??
          DEFAULT_SETTINGS.autoSaveResults
      );

      setDetectionDetails(
        settings.detectionDetails ??
          DEFAULT_SETTINGS.detectionDetails
      );

      setTwoFactor(
        settings.twoFactor ??
          DEFAULT_SETTINGS.twoFactor
      );
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  }, []);

  /*
   * Save settings.
   */
  const handleSave = () => {
    setIsSaving(true);

    const settings: SettingsData = {
      emailNotifications,
      resultNotifications,
      securityNotifications,
      autoSaveResults,
      detectionDetails,
      twoFactor,
    };

    /*
     * Temporary frontend storage.
     *
     * Later this will be replaced with the backend/database.
     */
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify(settings)
    );

    setTimeout(() => {
      setIsSaving(false);
      toast.success("Settings saved successfully.");
    }, 500);
  };

  /*
   * Reset settings.
   */
  const handleReset = () => {
    setEmailNotifications(
      DEFAULT_SETTINGS.emailNotifications
    );

    setResultNotifications(
      DEFAULT_SETTINGS.resultNotifications
    );

    setSecurityNotifications(
      DEFAULT_SETTINGS.securityNotifications
    );

    setAutoSaveResults(
      DEFAULT_SETTINGS.autoSaveResults
    );

    setDetectionDetails(
      DEFAULT_SETTINGS.detectionDetails
    );

    setTwoFactor(
      DEFAULT_SETTINGS.twoFactor
    );

    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify(DEFAULT_SETTINGS)
    );

    toast.success("Settings restored to defaults.");
  };

  /*
   * Toggle two-factor authentication.
   *
   * Actual authentication will be connected later.
   */
  const handleTwoFactorChange = () => {
    setTwoFactor((current) => !current);

    toast(
      "Two-factor authentication will be connected when authentication is implemented."
    );
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-[#334155] bg-[#0F172A]/60 p-6"
      >

        <h2 className="text-2xl font-bold text-slate-100">
          Settings
        </h2>

        <p className="mt-1 text-sm text-[#94A3B8]">
          Manage your account, notifications, detection
          preferences, and security options.
        </p>

      </motion.div>

      {/* Notifications */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="rounded-2xl border border-[#334155] bg-[#0F172A]/60"
      >

        <div className="flex items-center gap-4 border-b border-[#334155] p-6">

          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#A78BFA]/10 text-[#A78BFA]">
            <Bell size={21} />
          </div>

          <div>

            <h3 className="font-semibold text-slate-100">
              Notifications
            </h3>

            <p className="text-sm text-[#94A3B8]">
              Control how Reality Check keeps you informed.
            </p>

          </div>

        </div>

        <div className="divide-y divide-slate-800">

          <SettingRow
            title="Email notifications"
            description="Receive important account and system notifications."
            enabled={emailNotifications}
            onChange={() =>
              setEmailNotifications(
                (current) => !current
              )
            }
          />

          <SettingRow
            title="Detection result notifications"
            description="Receive notifications when an analysis is completed."
            enabled={resultNotifications}
            onChange={() =>
              setResultNotifications(
                (current) => !current
              )
            }
          />

          <SettingRow
            title="Security notifications"
            description="Receive alerts about important security events."
            enabled={securityNotifications}
            onChange={() =>
              setSecurityNotifications(
                (current) => !current
              )
            }
          />

        </div>

      </motion.section>

      {/* Detection Preferences */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-[#334155] bg-[#0F172A]/60"
      >

        <div className="flex items-center gap-4 border-b border-[#334155] p-6">

          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
            <SlidersHorizontal size={21} />
          </div>

          <div>

            <h3 className="font-semibold text-slate-100">
              Detection Preferences
            </h3>

            <p className="text-sm text-[#94A3B8]">
              Configure how analysis results are presented.
            </p>

          </div>

        </div>

        <div className="divide-y divide-slate-800">

          <SettingRow
            title="Automatically save results"
            description="Keep completed detection results available in your history."
            enabled={autoSaveResults}
            onChange={() =>
              setAutoSaveResults(
                (current) => !current
              )
            }
          />

          <SettingRow
            title="Show detailed detection information"
            description="Display scores, confidence values, and analysis findings."
            enabled={detectionDetails}
            onChange={() =>
              setDetectionDetails(
                (current) => !current
              )
            }
          />

        </div>

      </motion.section>

      {/* Security */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="rounded-2xl border border-[#334155] bg-[#0F172A]/60"
      >

        <div className="flex items-center gap-4 border-b border-[#334155] p-6">

          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
            <Shield size={21} />
          </div>

          <div>

            <h3 className="font-semibold text-slate-100">
              Security
            </h3>

            <p className="text-sm text-[#94A3B8]">
              Protect your Reality Check account.
            </p>

          </div>

        </div>

        <div className="divide-y divide-slate-800">

          <SettingRow
            title="Two-factor authentication"
            description="Add an additional security layer to your account."
            enabled={twoFactor}
            onChange={handleTwoFactorChange}
          />

          <button
            type="button"
            onClick={() =>
              toast(
                "Password management will be connected to authentication later."
              )
            }
            className="
              flex
              w-full
              items-center
              justify-between
              gap-5
              p-5
              text-left
              transition
              hover:bg-[#111C33]/30
            "
          >

            <div className="flex items-center gap-4">

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#111C33] text-[#94A3B8]">
                <Lock size={18} />
              </div>

              <div>

                <p className="font-medium text-slate-100">
                  Change password
                </p>

                <p className="mt-1 text-sm text-[#7A806D]">
                  Update your account password.
                </p>

              </div>

            </div>

            <span className="text-sm text-[#A78BFA]">
              Change
            </span>

          </button>

        </div>

      </motion.section>

      {/* Email Preferences */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-2xl border border-[#334155] bg-[#0F172A]/60 p-6"
      >

        <div className="flex items-start gap-4">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#A78BFA]/10 text-[#A78BFA]">
            <Mail size={21} />
          </div>

          <div className="flex-1">

            <h3 className="font-semibold text-slate-100">
              Email Preferences
            </h3>

            <p className="mt-1 text-sm leading-6 text-[#94A3B8]">
              Your email address is currently used for
              account-related communication. Email delivery
              settings will be connected when backend
              authentication is implemented.
            </p>

            <div className="mt-4 rounded-xl border border-[#334155] bg-[#F3EFE5]/40 px-4 py-3">

              <p className="text-xs uppercase tracking-wide text-[#7A806D]">
                Current email
              </p>

              <p className="mt-1 text-sm text-[#94A3B8]">
                test@example.com
              </p>

            </div>

          </div>

        </div>

      </motion.section>

      {/* Action Buttons */}
      <div className="flex flex-col justify-end gap-3 sm:flex-row">

        <button
          type="button"
          onClick={handleReset}
          className="
            flex
            items-center
            justify-center
            gap-2
            rounded-xl
            border
            border-[#334155]
            bg-[#0F172A]
            px-5
            py-3
            font-medium
            text-[#94A3B8]
            transition
            hover:border-[#BDB6A4]
            hover:bg-[#111C33]
          "
        >

          <RotateCcw size={17} />

          Reset

        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="
            flex
            items-center
            justify-center
            gap-2
            rounded-xl
            bg-[#8B5CF6]
            px-5
            py-3
            font-semibold
            text-slate-100
            shadow-lg
            shadow-[#8B5CF6]/20
            transition
            hover:bg-[#A78BFA]
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
        >

          <Save size={17} />

          {isSaving
            ? "Saving..."
            : "Save Settings"}

        </button>

      </div>

    </div>
  );
};

/*
 * Reusable toggle row.
 */
type SettingRowProps = {
  title: string;
  description: string;
  enabled: boolean;
  onChange: () => void;
};

const SettingRow = ({
  title,
  description,
  enabled,
  onChange,
}: SettingRowProps) => {
  return (
    <div className="flex items-center justify-between gap-6 p-5">

      <div>

        <p className="font-medium text-slate-100">
          {title}
        </p>

        <p className="mt-1 text-sm leading-5 text-[#7A806D]">
          {description}
        </p>

      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onChange}
        className={`
          relative
          h-6
          w-11
          shrink-0
          rounded-full
          transition
          ${enabled ? "bg-[#8B5CF6]" : "bg-[#1E293B]"}
        `}
      >

        <span
          className={`
            absolute
            top-1
            h-4
            w-4
            rounded-full
            bg-[#0F172A]
            transition
            ${enabled ? "left-6" : "left-1"}
          `}
        />

      </button>

    </div>
  );
};

export default Settings;























