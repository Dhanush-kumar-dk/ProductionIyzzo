import React, { useState, useEffect, useRef } from "react";
import { UserProfile } from "./types";
import AvatarCropModal from "./AvatarCropModal";
import {
  CameraIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  GlobeAltIcon,
  BuildingOfficeIcon,
  BriefcaseIcon,
  MapPinIcon,
  UserIcon,
  AtSymbolIcon,
} from "@heroicons/react/24/outline";
import { FaLinkedin, FaXTwitter, FaGithub } from "react-icons/fa6";

interface ProfileTabProps {
  profile: UserProfile;
  onSave: (updated: Partial<UserProfile>) => Promise<boolean>;
  showToast: (type: "success" | "error" | "info", message: string) => void;
}

export default function ProfileTab({ profile, onSave, showToast }: ProfileTabProps) {
  // Form State
  const [formData, setFormData] = useState<UserProfile>(profile);
  const [initialData, setInitialData] = useState<UserProfile>(profile);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Avatar Cropping State
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [tempImageSrc, setTempImageSrc] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Username validation state
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle");
  const [usernameMessage, setUsernameMessage] = useState<string>("");

  // Sync state if parent profile changes
  useEffect(() => {
    setFormData(profile);
    setInitialData(profile);
  }, [profile]);

  // Determine if form is dirty (modified)
  const isDirty = JSON.stringify(formData) !== JSON.stringify(initialData);

  // Debounced username availability check
  useEffect(() => {
    const rawUsername = formData.username.trim().toLowerCase();
    if (!rawUsername) {
      setUsernameStatus("invalid");
      setUsernameMessage("Username is required.");
      return;
    }

    if (rawUsername === initialData.username.trim().toLowerCase()) {
      setUsernameStatus("idle");
      setUsernameMessage("");
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(rawUsername)) {
      setUsernameStatus("invalid");
      setUsernameMessage("Use 3-30 letters, numbers, or underscores.");
      return;
    }

    setUsernameStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/profile?check_username=${encodeURIComponent(rawUsername)}&current_user_id=${formData.id}`);
        if (!res.ok) {
          setUsernameStatus("available");
          return;
        }
        const data = await res.json();
        if (data.available) {
          setUsernameStatus("available");
          setUsernameMessage("Username is available!");
        } else {
          setUsernameStatus("taken");
          setUsernameMessage(data.error || "This username is already taken.");
        }
      } catch (err) {
        setUsernameStatus("available");
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [formData.username, initialData.username, formData.id]);

  // Handle avatar file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("error", "Please upload a valid image file (PNG, JPG, WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast("error", "Avatar file size must be less than 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === "string") {
        setTempImageSrc(event.target.result);
        setCropModalOpen(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (usernameStatus === "taken" || usernameStatus === "invalid") {
      showToast("error", "Please choose a valid and available username.");
      return;
    }

    if (!formData.full_name.trim()) {
      showToast("error", "Full name cannot be empty.");
      return;
    }

    setIsSubmitting(true);
    const success = await onSave(formData);
    setIsSubmitting(false);

    if (success) {
      setInitialData(formData);
      showToast("success", "Profile updated successfully!");
    } else {
      showToast("error", "Failed to update profile. Please try again.");
    }
  };

  // User Initials fallback
  const getInitials = () => {
    if (formData.full_name?.trim()) {
      const parts = formData.full_name.trim().split(" ");
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (formData.email || "U").slice(0, 2).toUpperCase();
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      {/* Tab Header */}
      <div>
        <h2 className="text-h2 font-bold text-ink tracking-tight">Public profile</h2>
        <p className="text-caption text-ink-muted mt-1">
          Manage how your identity, bio, and social presence appear to other Yearnit buyers and community reviewers.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Avatar Section */}
        <div className="yn-card flex flex-col sm:flex-row items-center sm:items-start gap-6 p-5">
          <div className="relative group">
            {formData.avatar_url ? (
              <img
                src={formData.avatar_url}
                alt={formData.full_name || "User Avatar"}
                className="w-24 h-24 rounded-full object-cover border-2 border-brand shadow-xs"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-brand text-on-action font-extrabold flex items-center justify-center text-h2 shadow-xs border-2 border-surface">
                {getInitials()}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 p-2 bg-surface-inverse hover:bg-action text-ink-inverse rounded-full shadow-md transition"
              title="Upload new avatar"
              aria-label="Upload new avatar"
            >
              <CameraIcon className="w-4 h-4" />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <h4 className="text-h3 font-bold text-ink">Profile photo</h4>
            <p className="text-caption text-ink-muted leading-relaxed max-w-md">
              Square PNG, JPG, or WebP up to 5 MB. Click the camera icon to upload and position your avatar using our 1:1 circular cropper.
            </p>
            {formData.avatar_url && (
              <button
                type="button"
                onClick={() => setFormData({ ...formData, avatar_url: "" })}
                className="text-caption font-semibold text-danger hover:underline pt-1"
              >
                Remove photo and use initials
              </button>
            )}
          </div>
        </div>

        {/* Basic Information Grid */}
        <div className="yn-card p-6 space-y-5">
          <h3 className="text-h3 font-bold text-ink border-b border-border pb-3">Basic information</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Full Name */}
            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">
                Full name <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="e.g. Dhanush Kumar"
                  className="w-full text-body font-medium px-3.5 pr-9 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
                <UserIcon className="w-4 h-4 text-ink-subtle absolute right-3 top-3.5 pointer-events-none" />
              </div>
            </div>

            {/* Username */}
            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">
                Username <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })
                  }
                  placeholder="e.g. dhanush_dk"
                  className={`w-full text-body font-medium pl-8 pr-9 min-h-[44px] rounded-lg border bg-surface text-ink outline-none transition ${
                    usernameStatus === "taken" || usernameStatus === "invalid"
                      ? "border-danger bg-danger-bg"
                      : usernameStatus === "available"
                      ? "border-success bg-success-bg"
                      : "border-border-control"
                  }`}
                />
                <AtSymbolIcon className="w-4 h-4 text-ink-subtle absolute left-2.5 top-3.5 pointer-events-none" />
                <div className="absolute right-3 top-3.5">
                  {usernameStatus === "checking" && <ArrowPathIcon className="w-4 h-4 text-ink-subtle animate-spin" />}
                  {usernameStatus === "available" && <CheckCircleIcon className="w-4 h-4 text-success" />}
                  {(usernameStatus === "taken" || usernameStatus === "invalid") && (
                    <ExclamationCircleIcon className="w-4 h-4 text-danger" />
                  )}
                </div>
              </div>
              {usernameMessage && (
                <p
                  className={`text-caption mt-1 font-medium ${
                    usernameStatus === "available" ? "text-success" : "text-danger"
                  }`}
                >
                  {usernameMessage}
                </p>
              )}
            </div>
          </div>

          {/* Headline / Bio with 160 char counter */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-label font-semibold text-ink">
                Headline / bio
              </label>
              <span
                className={`text-caption font-bold ${
                  formData.headline.length > 150 ? "text-warning" : "text-ink-subtle"
                }`}
              >
                {formData.headline.length}/160
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={160}
              value={formData.headline}
              onChange={(e) => setFormData({ ...formData, headline: e.target.value })}
              placeholder="e.g. Tech enthusiast & audiophile reviewing the best budget earbuds and flagships on Yearnit."
              className="w-full text-body font-medium p-3 rounded-lg border border-border-control bg-surface text-ink outline-none transition resize-none"
            />
          </div>

          {/* Work & Location Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">Company</label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  placeholder="e.g. Acme Studio"
                  className="w-full text-body font-medium px-3.5 pr-9 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
                <BuildingOfficeIcon className="w-4 h-4 text-ink-subtle absolute right-3 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">Job title</label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.job_title}
                  onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                  placeholder="e.g. Hardware Reviewer"
                  className="w-full text-body font-medium px-3.5 pr-9 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
                <BriefcaseIcon className="w-4 h-4 text-ink-subtle absolute right-3 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">Location</label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g. Bengaluru, India"
                  className="w-full text-body font-medium px-3.5 pr-9 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
                <MapPinIcon className="w-4 h-4 text-ink-subtle absolute right-3 top-3.5 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Online Presence & Social Links */}
        <div className="yn-card p-6 space-y-5">
          <h3 className="text-h3 font-bold text-ink border-b border-border pb-3">Website &amp; social links</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">Personal website / blog</label>
              <div className="relative">
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  placeholder="https://yourdomain.com"
                  className="w-full text-body font-medium pl-9 pr-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
                <GlobeAltIcon className="w-4 h-4 text-ink-subtle absolute left-3 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">LinkedIn profile</label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.social_links.linkedin}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      social_links: { ...formData.social_links, linkedin: e.target.value },
                    })
                  }
                  placeholder="linkedin.com/in/username"
                  className="w-full text-body font-medium pl-9 pr-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
                <FaLinkedin className="w-4 h-4 text-link absolute left-3 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">X (Twitter)</label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.social_links.twitter}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      social_links: { ...formData.social_links, twitter: e.target.value },
                    })
                  }
                  placeholder="@handle"
                  className="w-full text-body font-medium pl-9 pr-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
                <FaXTwitter className="w-4 h-4 text-ink absolute left-3 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">GitHub profile</label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.social_links.github}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      social_links: { ...formData.social_links, github: e.target.value },
                    })
                  }
                  placeholder="github.com/username"
                  className="w-full text-body font-medium pl-9 pr-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
                <FaGithub className="w-4 h-4 text-ink absolute left-3 top-3.5 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Actions Bar */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-surface border border-border shadow-xs">
          <div className="text-caption text-ink-subtle">
            {isDirty ? (
              <span className="text-action font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-brand animate-pulse" />
                Unsaved modifications detected
              </span>
            ) : (
              <span>All changes saved to database</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {isDirty && (
              <button
                type="button"
                onClick={() => setFormData(initialData)}
                className="px-4 min-h-[44px] text-label font-semibold text-ink-muted hover:text-ink transition"
              >
                Reset
              </button>
            )}
            <button
              type="submit"
              disabled={!isDirty || isSubmitting || usernameStatus === "taken" || usernameStatus === "invalid"}
              className="yn-btn yn-btn--action flex items-center gap-2"
            >
              {isSubmitting && <ArrowPathIcon className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? "Saving changes..." : "Save changes"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Crop Modal */}
      {cropModalOpen && (
        <AvatarCropModal
          imageSrc={tempImageSrc}
          onCropComplete={async (croppedDataUrl) => {
            setFormData((prev) => ({ ...prev, avatar_url: croppedDataUrl }));
            showToast("info", "Uploading avatar to Cloudflare R2 storage...");
            try {
              const res = await fetch("/api/upload-screenshot", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  image_data: croppedDataUrl,
                  category: "avatar",
                  user_id: formData.id,
                  filename: "avatar.jpg",
                }),
              });
              const data = await res.json();
              if (data.url) {
                setFormData((prev) => ({ ...prev, avatar_url: data.url }));
                showToast("success", "Avatar stored securely in Cloudflare R2!");
              } else {
                showToast("info", "Avatar ready. Click Save Changes to store.");
              }
            } catch {
              showToast("info", "Avatar ready. Click Save Changes to store.");
            }
          }}
          onClose={() => setCropModalOpen(false)}
        />
      )}
    </div>
  );
}
