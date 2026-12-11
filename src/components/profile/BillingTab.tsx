import { useState } from "react";
import { UserBilling } from "./types";
import {
  BanknotesIcon,
  ArrowUpRightIcon,
  CreditCardIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";

interface BillingTabProps {
  billing: UserBilling;
  onUpdateBilling: (updated: UserBilling) => Promise<boolean>;
  showToast: (type: "success" | "error" | "info", message: string) => void;
}

export default function BillingTab({ billing, onUpdateBilling, showToast }: BillingTabProps) {
  const [data, setData] = useState<UserBilling>(billing);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = JSON.stringify(data) !== JSON.stringify(billing);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const ok = await onUpdateBilling(data);
    setIsSaving(false);
    if (ok) {
      showToast("success", "Payout details saved successfully!");
    } else {
      showToast("error", "Failed to update payout details.");
    }
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      <div>
        <h2 className="text-h2 font-bold text-ink tracking-tight">Earnings &amp; payout wallet</h2>
        <p className="text-caption text-ink-muted mt-1">
          Track your verified affiliate reward credits, cashback balances, and configure fast UPI or direct bank withdrawal methods.
        </p>
      </div>

      {/* Wallet Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-brand-tint border border-border shadow-xs relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-10">
            <BanknotesIcon className="w-32 h-32 text-ink" />
          </div>
          <span className="yn-overline font-bold text-ink-muted block">
            Available for withdrawal
          </span>
          <div className="text-price-lg font-extrabold text-ink mt-2 tracking-tight">
            ₹{data.wallet_balance.toLocaleString("en-IN")}
          </div>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => showToast("info", "Withdrawal request submitted! Processed in 24 hours.")}
              disabled={data.wallet_balance <= 0}
              className="yn-btn yn-btn--action inline-flex items-center gap-1.5"
            >
              <span>Withdraw to UPI</span>
              <ArrowUpRightIcon className="w-4 h-4" />
            </button>
            <span className="text-caption text-ink-muted font-medium">Min: ₹100</span>
          </div>
        </div>

        <div className="yn-card p-5 relative overflow-hidden">
          <span className="yn-overline font-bold text-ink-subtle block">
            Pending affiliate cashback
          </span>
          <div className="text-price-lg font-extrabold text-ink mt-2 tracking-tight">
            ₹{data.pending_cashback.toLocaleString("en-IN")}
          </div>
          <p className="text-caption text-ink-muted mt-4 leading-relaxed">
            Credits verify within 30 days after Amazon return window closes. Automatically moved to available balance.
          </p>
        </div>
      </div>

      {/* Payout Details Form */}
      <div className="yn-card p-6 space-y-5">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3 flex items-center gap-2">
          <CreditCardIcon className="w-5 h-5 text-action" />
          Configure payout method
        </h3>

        <form onSubmit={handleSave} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-label font-semibold text-ink mb-1.5">Payout method</label>
            <div className="grid grid-cols-3 gap-3">
              {(["UPI", "Bank", "Amazon Gift Card"] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setData({ ...data, payout_method: method })}
                  className={`min-h-[44px] px-3 rounded-lg border text-caption font-bold transition text-center ${
                    data.payout_method === method
                      ? "border-action bg-brand-tint text-ink"
                      : "border-border-control bg-surface hover:bg-surface-sunken text-ink-muted"
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          {data.payout_method === "UPI" && (
            <div>
              <label className="block text-label font-semibold text-ink mb-1.5">
                UPI ID (VPA) <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                value={data.upi_id}
                onChange={(e) => setData({ ...data, upi_id: e.target.value })}
                placeholder="e.g. yourname@okhdfcbank or 9876543210@paytm"
                className="w-full text-body font-medium px-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
              />
              <p className="text-caption text-ink-subtle mt-1.5 flex items-center gap-1">
                <ShieldCheckIcon className="w-4 h-4 text-success" /> Instant zero-fee payout to Google Pay, PhonePe, or Paytm.
              </p>
            </div>
          )}

          {data.payout_method === "Bank" && (
            <div className="space-y-3">
              <div>
                <label className="block text-label font-semibold text-ink mb-1.5">Bank account number</label>
                <input
                  type="text"
                  value={data.account_number || ""}
                  onChange={(e) => setData({ ...data, account_number: e.target.value })}
                  placeholder="Enter account number"
                  className="w-full text-body font-medium px-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
              </div>
              <div>
                <label className="block text-label font-semibold text-ink mb-1.5">IFSC code</label>
                <input
                  type="text"
                  value={data.ifsc_code || ""}
                  onChange={(e) => setData({ ...data, ifsc_code: e.target.value.toUpperCase() })}
                  placeholder="e.g. HDFC0001234"
                  className="w-full text-body font-medium px-3.5 min-h-[44px] rounded-lg border border-border-control bg-surface text-ink outline-none transition"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={!isDirty || isSaving}
            className="yn-btn yn-btn--action"
          >
            {isSaving ? "Saving..." : "Save payout settings"}
          </button>
        </form>
      </div>

      {/* Payout History */}
      <div className="yn-card p-6 space-y-4">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3">Recent payout history</h3>
        <div className="text-center py-6 text-ink-subtle text-caption">
          <CheckCircleIcon className="w-8 h-8 text-ink-subtle mx-auto mb-2" />
          <p className="font-semibold text-ink-muted">No previous withdrawal requests yet.</p>
          <p className="text-caption text-ink-subtle mt-0.5">When you cash out your rewards, records will appear here.</p>
        </div>
      </div>
    </div>
  );
}
