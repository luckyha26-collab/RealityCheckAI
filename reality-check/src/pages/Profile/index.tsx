import { useEffect, useState } from "react";
import {
  Camera,
  Mail,
  User,
  ShieldCheck,
  CalendarDays,
  Save,
} from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

type ProfileData = {
  fullName: string;
  email: string;
  avatar: string | null;
};

const PROFILE_STORAGE_KEY = "reality_check_profile";

const Profile = () => {
  const [fullName, setFullName] = useState("Test User");
  const [email, setEmail] = useState("test@example.com");
  const [avatar, setAvatar] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);

  /*
   * Load saved profile information when the page opens.
   */
  useEffect(() => {
    const savedProfile = localStorage.getItem(
      PROFILE_STORAGE_KEY
    );

    if (!savedProfile) {
      return;
    }

    try {
      const profile: ProfileData = JSON.parse(savedProfile);

      setFullName(profile.fullName ?? "Test User");
      setEmail(profile.email ?? "test@example.com");
      setAvatar(profile.avatar ?? null);
    } catch (error) {
      console.error("Failed to load profile:", error);
    }
  }, []);

  /*
   * Handle profile picture selection.
   */
  const handleAvatarChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile picture must be smaller than 5 MB.");
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    setAvatar(imageUrl);

    toast.success("Profile picture selected.");
  };

  /*
   * Save profile information.
   */
  const handleSave = () => {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      toast.error("Full name cannot be empty.");
      return;
    }

    if (!trimmedEmail) {
      toast.error("Email address cannot be empty.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmedEmail)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setIsSaving(true);

    const profile: ProfileData = {
      fullName: trimmedName,
      email: trimmedEmail,
      avatar,
    };

    localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify(profile)
    );

    setTimeout(() => {
      setIsSaving(false);
      toast.success("Profile updated successfully.");
    }, 500);
  };

  return (
    <div className="min-h-full space-y-6 text-[#F8FAFC]">

      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="
          rounded-2xl
          border
          border-[#334155]
          bg-[#0F172A]/80
          p-6
          shadow-lg
          shadow-black/10
        "
      >
        <h2 className="text-2xl font-bold text-[#F8FAFC]">
          Profile Information
        </h2>

        <p className="mt-1 text-sm text-[#94A3B8]">
          Manage your personal information and account details.
        </p>
      </motion.div>

      {/* Profile Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid gap-6 lg:grid-cols-3"
      >

        {/* Profile Picture Card */}
        <div
          className="
            rounded-2xl
            border
            border-[#334155]
            bg-[#0F172A]/80
            p-6
          "
        >
          <div className="flex flex-col items-center">

            {/* Avatar */}
            <div className="relative">

              <div
                className="
                  flex
                  h-32
                  w-32
                  items-center
                  justify-center
                  overflow-hidden
                  rounded-full
                  border-4
                  border-[#8B5CF6]/40
                  bg-gradient-to-br
                  from-[#8B5CF6]
                  to-[#6D28D9]
                  shadow-lg
                  shadow-[#8B5CF6]/20
                "
              >
                {avatar ? (
                  <img
                    src={avatar}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User
                    size={52}
                    className="text-[#F8FAFC]"
                  />
                )}
              </div>

              {/* Camera Button */}
              <label
                htmlFor="profile-avatar"
                className="
                  absolute
                  bottom-1
                  right-1
                  flex
                  h-10
                  w-10
                  cursor-pointer
                  items-center
                  justify-center
                  rounded-full
                  border-4
                  border-[#0F172A]
                  bg-[#8B5CF6]
                  text-[#F8FAFC]
                  shadow-lg
                  shadow-[#8B5CF6]/30
                  transition
                  hover:bg-[#A78BFA]
                  hover:scale-105
                "
              >
                <Camera size={17} />

                <input
                  id="profile-avatar"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </label>

            </div>

            {/* User Name */}
            <h3 className="mt-5 text-xl font-semibold text-[#F8FAFC]">
              {fullName || "Your Name"}
            </h3>

            {/* Email */}
            <p className="mt-1 break-all text-center text-sm text-[#94A3B8]">
              {email || "your@email.com"}
            </p>

            {/* Account Status */}
            <div
              className="
                mt-5
                flex
                items-center
                gap-2
                rounded-full
                border
                border-emerald-500/30
                bg-emerald-500/10
                px-4
                py-2
                text-xs
                font-medium
                text-emerald-400
              "
            >
              <ShieldCheck size={14} />
              Account Active
            </div>

          </div>
        </div>

        {/* Personal Information */}
        <div
          className="
            rounded-2xl
            border
            border-[#334155]
            bg-[#0F172A]/80
            p-6
            lg:col-span-2
          "
        >

          <div className="mb-6">
            <h3 className="text-lg font-semibold text-[#F8FAFC]">
              Personal Information
            </h3>

            <p className="mt-1 text-sm text-[#94A3B8]">
              Update the information associated with your account.
            </p>
          </div>

          <div className="space-y-5">

            {/* Full Name */}
            <div>
              <label
                htmlFor="profile-name"
                className="mb-2 block text-sm font-medium text-[#94A3B8]"
              >
                Full Name
              </label>

              <div className="relative">

                <User
                  size={18}
                  className="
                    absolute
                    left-4
                    top-1/2
                    -translate-y-1/2
                    text-[#A78BFA]
                  "
                />

                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(event) =>
                    setFullName(event.target.value)
                  }
                  placeholder="Enter your full name"
                  className="
                    w-full
                    rounded-xl
                    border
                    border-[#334155]
                    bg-[#111C33]
                    py-3.5
                    pl-11
                    pr-4
                    text-[#F8FAFC]
                    outline-none
                    transition
                    placeholder:text-[#64748B]
                    hover:border-[#475569]
                    focus:border-[#8B5CF6]
                    focus:ring-2
                    focus:ring-[#8B5CF6]/20
                  "
                />

              </div>
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="profile-email"
                className="mb-2 block text-sm font-medium text-[#94A3B8]"
              >
                Email Address
              </label>

              <div className="relative">

                <Mail
                  size={18}
                  className="
                    absolute
                    left-4
                    top-1/2
                    -translate-y-1/2
                    text-[#A78BFA]
                  "
                />

                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  placeholder="Enter your email"
                  className="
                    w-full
                    rounded-xl
                    border
                    border-[#334155]
                    bg-[#111C33]
                    py-3.5
                    pl-11
                    pr-4
                    text-[#F8FAFC]
                    outline-none
                    transition
                    placeholder:text-[#64748B]
                    hover:border-[#475569]
                    focus:border-[#8B5CF6]
                    focus:ring-2
                    focus:ring-[#8B5CF6]/20
                  "
                />

              </div>
            </div>

            {/* Account Created */}
            <div>

              <label className="mb-2 block text-sm font-medium text-[#94A3B8]">
                Account Created
              </label>

              <div
                className="
                  flex
                  items-center
                  gap-3
                  rounded-xl
                  border
                  border-[#334155]
                  bg-[#111C33]
                  px-4
                  py-3.5
                  text-[#94A3B8]
                "
              >
                <CalendarDays
                  size={18}
                  className="text-[#A78BFA]"
                />

                <span>August 2026</span>

              </div>

            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-2">

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="
                  flex
                  items-center
                  gap-2
                  rounded-xl
                  bg-[#8B5CF6]
                  px-5
                  py-3
                  font-semibold
                  text-[#F8FAFC]
                  shadow-lg
                  shadow-[#8B5CF6]/20
                  transition
                  hover:bg-[#7C3AED]
                  hover:shadow-[#8B5CF6]/40
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              >

                <Save size={18} />

                {isSaving
                  ? "Saving..."
                  : "Save Changes"}

              </button>

            </div>

          </div>

        </div>

      </motion.div>

      {/* Account Information */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="
          rounded-2xl
          border
          border-[#334155]
          bg-[#0F172A]/80
          p-6
        "
      >

        <h3 className="text-lg font-semibold text-[#F8FAFC]">
          Account Information
        </h3>

        <div className="mt-5 grid gap-4 md:grid-cols-3">

          {/* Status */}
          <div
            className="
              rounded-xl
              border
              border-[#334155]
              bg-[#111C33]
              p-4
            "
          >

            <p className="text-xs uppercase tracking-wide text-[#64748B]">
              Account Status
            </p>

            <p className="mt-2 font-semibold text-emerald-400">
              Active
            </p>

          </div>

          {/* Type */}
          <div
            className="
              rounded-xl
              border
              border-[#334155]
              bg-[#111C33]
              p-4
            "
          >

            <p className="text-xs uppercase tracking-wide text-[#64748B]">
              Account Type
            </p>

            <p className="mt-2 font-semibold text-[#F8FAFC]">
              Standard
            </p>

          </div>

          {/* Security */}
          <div
            className="
              rounded-xl
              border
              border-[#334155]
              bg-[#111C33]
              p-4
            "
          >

            <p className="text-xs uppercase tracking-wide text-[#64748B]">
              Security
            </p>

            <p className="mt-2 font-semibold text-[#A78BFA]">
              Protected
            </p>

          </div>

        </div>

      </motion.div>

    </div>
  );
};

export default Profile;