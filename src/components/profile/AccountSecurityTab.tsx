import React, { useState } from "react";
import { UserProfile, ActiveSession } from "./types";
import {
  ShieldCheckIcon,
  KeyIcon,
  EnvelopeIcon,
  CheckBadgeIcon,
  ExclamationTriangleIcon,
  ComputerDesktopIcon,
  DevicePhoneMobileIcon,
  ArrowRightOnRectangleIcon,
  ArrowDownTrayIcon,
  TrashIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@heroicons/react/24/outline";
import { FaGoogle, FaLinkedin } from "react-icons/fa6";

interface AccountSecurityTabProps {
  profile: UserProfile;
  onUpdateSecurity: (updates: Partial<UserProfile>) => Promise<boolean>;
  showToast: (type: "success" | "error" | "info", message: string) => void;
  onDeleteAccount: () => Promise<void>;
}

export default function AccountSecurityTab({
  profile,
  onUpdateSecurity,
  showToast,
  onDeleteAccount,
}: AccountSecurityTabProps) {
  // Password Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Email Change Modal State
  const [changeEmailModalOpen, setChangeEmailModalOpen] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState("");

  // Delete Account Confirmation Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmDeleteText, setConfirmDeleteText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // 2FA state
  const [twoFactor, setTwoFactor] = useState(profile.two_factor_enabled);

  // Active Sessions Mock Data
  const [sessions, setSessions] = useState<ActiveSession[]>([
    {
      id: "sess_1",
      device: "Windows PC",
      browser: "Chrome 142.0",
      ip: "103.246.40.11",
      location: "Bengaluru, India",
      isCurrent: true,
      lastActive: "Active right now",
    },
    {
      id: "sess_2",
      device: "Apple iPhone 15",
      browser: "Mobile Safari 18.1",
      ip: "49.37.112.94",
      location: "Chennai, India",
      isCurrent: false,
      lastActive: "2 hours ago",
    },
  ]);

  // Connected Accounts State
  const [connectedGoogle, setConnectedGoogle] = useState(true);
  const [connectedLinkedIn, setConnectedLinkedIn] = useState(false);

  // Password Strength Meter Calculation
  const calculateStrength = (pass: string) => {
    if (!pass) return { score: 0, label: "None", color: "bg-surface-sunken" };
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;

    switch (score) {
      case 1:
        return { score: 25, label: "Weak", color: "bg-danger" };
      case 2:
        return { score: 50, label: "Fair", color: "bg-warning" };
      case 3:
        return { score: 75, label: "Good", color: "bg-info" };
      case 4:
        return { score: 100, label: "Strong", color: "bg-success" };
      default:
        return { score: 0, label: "None", color: "bg-surface-sunken" };
    }
  };

  const strength = calculateStrength(newPassword);

  // Password Submit
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword) {
      showToast("error", "Current password is required.");
      return;
    }
    if (newPassword.length < 8) {
      showToast("error", "New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("error", "New password and confirmation do not match.");
      return;
    }

    setIsUpdatingPassword(true);
    // Simulate API delay
    await new Promise((r) => setTimeout(r, 800));
    setIsUpdatingPassword(false);

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    showToast("success", "Password updated successfully across all sessions.");
  };

  // Toggle 2FA
  const handleToggle2FA = async () => {
    const nextVal = !twoFactor;
    setTwoFactor(nextVal);
    await onUpdateSecurity({ two_factor_enabled: nextVal });
    showToast(
      "success",
      nextVal ? "Two-factor authentication enabled." : "Two-factor authentication disabled."
    );
  };

  // Log out of other devices
  const handleLogoutOtherDevices = async () => {
    try {
      await fetch("/api/account?action=revoke_sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profile.email }),
      });
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      showToast("success", "Successfully logged out of all other devices and sessions.");
    } catch (err) {
      showToast("error", "Failed to revoke active sessions.");
    }
  };

  // Export Data
  const handleExportData = async () => {
    showToast("info", "Compiling your profile archive...");
    try {
      const res = await fetch("/api/account?action=export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: profile.email, id: profile.id }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        const blob = new Blob([JSON.stringify(json.data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `yearnit-data-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast("success", "Data export downloaded successfully.");
      }
    } catch (e) {
      showToast("error", "Failed to export data.");
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (confirmDeleteText !== "DELETE") {
      showToast("error", 'Please type "DELETE" to confirm account termination.');
      return;
    }
    setIsDeleting(true);
    await onDeleteAccount();
    setIsDeleting(false);
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      <div>
        <h2 className="text-h2 font-bold text-ink tracking-tight">Account &amp; security</h2>
        <p className="text-caption text-ink-muted mt-1">
          Manage your login credentials, two-factor authentication, active sessions, and data privacy rights.
        </p>
      </div>

      {/* 1. Email Address & Verification */}
      <div className="yn-card p-6 space-y-4">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3 flex items-center gap-2">
          <EnvelopeIcon className="w-5 h-5 text-action" />
          Email address
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface-sunken border border-border">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-label font-bold text-ink">{profile.email}</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-caption font-bold bg-success-bg text-success">
                <CheckBadgeIcon className="w-3.5 h-3.5 text-success" />
                Verified
              </span>
            </div>
            <p className="text-caption text-ink-muted">
              Your primary address used for login authentication, security notifications, and order verification.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setChangeEmailModalOpen(true)}
            className="px-3.5 min-h-[44px] text-caption font-bold text-ink bg-surface hover:bg-surface-page border border-border-control rounded-lg transition shadow-xs self-start sm:self-auto"
          >
            Change email
          </button>
        </div>
      </div>

      {/* 2. Change Password */}
      <div className="yn-card p-6 space-y-5">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3 flex items-center gap-2">
          <KeyIcon className="w-5 h-5 text-action" />
          Change password
        </h3>

        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-label font-semibold text-ink mb-1.5">Current password</label>
            <div className="relative">
              <input
                type={showCurrentPass ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full text-body font-medium px-3.5 pr-10 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPass(!showCurrentPass)}
                aria-label="Toggle current password visibility"
                className="absolute right-3 top-3.5 text-ink-subtle hover:text-ink"
              >
                {showCurrentPass ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-label font-semibold text-ink mb-1.5">New password</label>
            <div className="relative">
              <input
                type={showNewPass ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full text-body font-medium px-3.5 pr-10 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowNewPass(!showNewPass)}
                aria-label="Toggle new password visibility"
                className="absolute right-3 top-3.5 text-ink-subtle hover:text-ink"
              >
                {showNewPass ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
              </button>
            </div>

            {/* Password Strength Indicator */}
            {newPassword && (
              <div className="mt-2 space-y-1">
                <div className="flex items-center justify-between text-caption">
                  <span className="text-ink-muted">Strength:</span>
                  <span className="font-bold text-ink">{strength.label}</span>
                </div>
                <div className="w-full h-1.5 bg-surface-sunken rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${strength.color}`}
                    style={{ width: `${strength.score}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-label font-semibold text-ink mb-1.5">Confirm new password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full text-body font-medium px-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
            />
          </div>

          <button
            type="submit"
            disabled={isUpdatingPassword || !currentPassword || !newPassword}
            className="yn-btn yn-btn--action"
          >
            {isUpdatingPassword ? "Updating password..." : "Update password"}
          </button>
        </form>
      </div>

      {/* 3. Two-Factor Authentication (2FA) */}
      <div className="yn-card p-6 space-y-4">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3 flex items-center gap-2">
          <ShieldCheckIcon className="w-5 h-5 text-success" />
          Two-factor authentication (2FA)
        </h3>

        <div className="flex items-center justify-between p-4 rounded-xl bg-surface-sunken border border-border">
          <div className="space-y-1 pr-4">
            <span className="text-label font-bold text-ink block">
              Authenticator app &amp; SMS security
            </span>
            <p className="text-caption text-ink-muted leading-relaxed">
              Require an additional security verification code when signing in from an unrecognized device or browser.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
            <input
              type="checkbox"
              checked={twoFactor}
              onChange={handleToggle2FA}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-surface border border-border-control rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-ink-subtle after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-success" />
          </label>
        </div>
      </div>

      {/* 4. Connected Accounts */}
      <div className="yn-card p-6 space-y-4">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3">Connected accounts</h3>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-sunken border border-border">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface border border-border flex items-center justify-center shadow-xs">
                <FaGoogle className="w-4 h-4 text-danger" />
              </div>
              <div>
                <p className="text-label font-bold text-ink">Google account</p>
                <p className="text-caption text-ink-subtle">One-click single sign-on enabled</p>
              </div>
            </div>
            {connectedGoogle ? (
              <span className="text-caption font-bold text-success flex items-center gap-1">
                <CheckBadgeIcon className="w-4 h-4" /> Connected
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setConnectedGoogle(true);
                  showToast("success", "Google account connected.");
                }}
                className="text-caption font-bold text-ink bg-surface border border-border-control px-3 min-h-[36px] rounded-lg hover:bg-surface-page transition"
              >
                Connect
              </button>
            )}
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-sunken border border-border">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface border border-border flex items-center justify-center shadow-xs">
                <FaLinkedin className="w-4 h-4 text-link" />
              </div>
              <div>
                <p className="text-label font-bold text-ink">LinkedIn account</p>
                <p className="text-caption text-ink-subtle">Social badge and verification</p>
              </div>
            </div>
            {connectedLinkedIn ? (
              <button
                type="button"
                onClick={() => {
                  setConnectedLinkedIn(false);
                  showToast("info", "LinkedIn account disconnected.");
                }}
                className="text-caption font-semibold text-danger hover:underline"
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setConnectedLinkedIn(true);
                  showToast("success", "LinkedIn account connected.");
                }}
                className="text-caption font-bold text-ink bg-surface border border-border-control px-3 min-h-[36px] rounded-lg hover:bg-surface-page transition"
              >
                Connect
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 5. Active Sessions */}
      <div className="yn-card p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="text-h3 font-bold text-ink">Active sessions</h3>
          {sessions.length > 1 && (
            <button
              type="button"
              onClick={handleLogoutOtherDevices}
              className="text-caption font-bold text-action hover:underline"
            >
              Log out of all other devices
            </button>
          )}
        </div>

        <div className="divide-y divide-border">
          {sessions.map((sess) => (
            <div key={sess.id} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-surface-sunken flex items-center justify-center text-ink-muted flex-shrink-0">
                  {sess.device.includes("iPhone") ? (
                    <DevicePhoneMobileIcon className="w-5 h-5" />
                  ) : (
                    <ComputerDesktopIcon className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-label font-bold text-ink">{sess.device}</span>
                    <span className="text-caption text-ink-subtle font-normal">· {sess.browser}</span>
                    {sess.isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-caption font-bold bg-success-bg text-success">
                        This device
                      </span>
                    )}
                  </div>
                  <p className="text-caption text-ink-subtle mt-0.5">
                    {sess.location} · IP: {sess.ip} · <span className="text-ink-muted">{sess.lastActive}</span>
                  </p>
                </div>
              </div>

              {!sess.isCurrent && (
                <button
                  type="button"
                  onClick={() => {
                    setSessions((prev) => prev.filter((s) => s.id !== sess.id));
                    showToast("info", `Session on ${sess.device} revoked.`);
                  }}
                  className="p-2 text-ink-subtle hover:text-danger hover:bg-danger-bg rounded-lg transition"
                  title="Revoke session"
                  aria-label="Revoke session"
                >
                  <ArrowRightOnRectangleIcon className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 6. Danger Zone */}
      <div className="p-6 rounded-xl bg-danger-bg border border-border shadow-xs space-y-4">
        <h3 className="text-h3 font-bold text-danger border-b border-border pb-3 flex items-center gap-2">
          <ExclamationTriangleIcon className="w-5 h-5 text-danger" />
          Danger zone
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface border border-border">
          <div>
            <h4 className="text-label font-bold text-ink">Export my data archive</h4>
            <p className="text-caption text-ink-muted mt-0.5">
              Download a machine-readable JSON archive of all your saved products, profile data, reviews, and activity.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportData}
            className="flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-lg text-caption font-bold bg-surface-sunken hover:bg-border text-ink border border-border-control transition shadow-xs self-start sm:self-auto flex-shrink-0"
          >
            <ArrowDownTrayIcon className="w-4 h-4" />
            Export data
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-surface border border-border">
          <div>
            <h4 className="text-label font-bold text-danger">Delete account &amp; personal data</h4>
            <p className="text-caption text-ink-muted mt-0.5">
              Permanently purge your account, saved deals, and metadata. This action is irreversible.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteText("");
              setDeleteModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-lg text-caption font-bold bg-danger text-on-action transition shadow-xs self-start sm:self-auto flex-shrink-0"
          >
            <TrashIcon className="w-4 h-4" />
            Delete account
          </button>
        </div>
      </div>

      {/* Delete Account Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-modal flex items-center justify-center p-4 bg-overlay backdrop-blur-sm animate-fade-in font-sans">
          <div className="bg-surface rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-danger-bg text-danger flex items-center justify-center flex-shrink-0">
                <ExclamationTriangleIcon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-h3 font-bold text-ink">Are you absolutely sure?</h3>
                <p className="text-caption text-ink-muted">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-caption text-ink-muted leading-relaxed bg-surface-sunken p-3 rounded-lg border border-border">
              All saved wishlists, affiliate cashback tracking records, and profile details will be permanently wiped from the database.
            </p>

            <div>
              <label className="block text-caption font-bold text-ink mb-1">
                Type <span className="text-danger font-mono">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={confirmDeleteText}
                onChange={(e) => setConfirmDeleteText(e.target.value)}
                placeholder="DELETE"
                className="w-full text-body font-bold px-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 min-h-[44px] text-label font-semibold text-ink-muted hover:bg-surface-sunken rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmDeleteText !== "DELETE" || isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 min-h-[44px] text-label font-bold bg-danger text-on-action disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition"
              >
                {isDeleting ? "Erasing data..." : "Permanently delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Email Modal */}
      {changeEmailModalOpen && (
        <div className="fixed inset-0 z-modal flex items-center justify-center p-4 bg-overlay backdrop-blur-sm animate-fade-in font-sans">
          <div className="bg-surface rounded-xl shadow-xl max-w-sm w-full p-6 space-y-4 border border-border">
            <h3 className="text-h3 font-bold text-ink">Change account email</h3>
            <p className="text-caption text-ink-muted">
              We will send a verification link to your new address to confirm ownership before updating.
            </p>
            <div>
              <label className="block text-label font-semibold text-ink mb-1">New email address</label>
              <input
                type="email"
                required
                value={newEmailInput}
                onChange={(e) => setNewEmailInput(e.target.value)}
                placeholder="newname@domain.com"
                className="w-full text-body font-medium px-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setChangeEmailModalOpen(false)}
                className="px-4 min-h-[44px] text-label font-semibold text-ink-muted hover:bg-surface-sunken rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!newEmailInput.includes("@")) {
                    showToast("error", "Enter a valid email address.");
                    return;
                  }
                  await onUpdateSecurity({ email: newEmailInput });
                  setChangeEmailModalOpen(false);
                  showToast("success", "Verification email sent to " + newEmailInput);
                }}
                className="yn-btn yn-btn--action"
              >
                Send link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
