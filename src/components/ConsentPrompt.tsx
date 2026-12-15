import { useEffect, useState } from "react";
import Modal from "./ui/Modal";
import ConsentChecks from "./ConsentChecks";
import { BrandMark } from "./BrandLogo";
import { answerConsent, useConsentPrompt } from "../utils/consentPrompt";

/**
 * Shown after sign-in to anyone who has not agreed to the current privacy notice: people who
 * used "Continue with Google" from the Sign in tab, accounts created before this existed, and
 * everyone again whenever NOTICE_VERSION changes. Closing it counts as declining (signs out).
 */
export default function ConsentPrompt() {
  const { open, defaultMarketing } = useConsentPrompt();
  const [age, setAge] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [tried, setTried] = useState(false);
  const [underage, setUnderage] = useState(false);

  useEffect(() => {
    if (open) {
      setAge(false);
      setMarketing(defaultMarketing);
      setTried(false);
      setUnderage(false);
    }
  }, [open, defaultMarketing]);

  if (!open) return null;

  const decline = () => answerConsent({ agreed: false, marketing: false, underage });
  const agree = () => {
    if (!age) {
      setTried(true);
      return;
    }
    answerConsent({ agreed: true, marketing });
  };

  return (
    <Modal onClose={decline} labelledBy="consent-title" className="w-full max-w-sm">
      <div className="rounded-3xl border border-ink-100 bg-white p-6 font-poppins shadow-2xl sm:p-7">
        <BrandMark className="mx-auto mb-3 h-11 w-11" />
        {underage ? (
          <>
            <h2 id="consent-title" className="text-center text-lg font-extrabold text-ink-950">
              Accounts are for adults
            </h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-ink-600">
              Yearnit accounts are only for people aged 18 or older, so we'll sign you out. You can still browse reviews and save
              deals on this device without an account.
            </p>
            <button
              type="button"
              onClick={decline}
              className="mt-5 w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
            >
              OK, sign me out
            </button>
          </>
        ) : (
          <>
            <h2 id="consent-title" className="text-center text-lg font-extrabold text-ink-950">
              One quick check
            </h2>
            <p className="mt-1 mb-4 text-center text-sm text-ink-500">
              Before we set up your account, please confirm the following. We ask this once, and again only if our privacy notice
              changes.
            </p>
            <ConsentChecks
              idPrefix="prompt"
              age={age}
              marketing={marketing}
              onAge={setAge}
              onMarketing={setMarketing}
              showAgeError={tried}
            />
            <button
              type="button"
              onClick={agree}
              className="mt-5 w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              Continue
            </button>
            <div className="mt-3 flex items-center justify-between text-[12px] font-semibold">
              <button type="button" onClick={() => setUnderage(true)} className="text-ink-500 hover:text-ink-900 hover:underline">
                I'm under 18
              </button>
              <button type="button" onClick={decline} className="text-ink-500 hover:text-ink-900 hover:underline">
                Cancel and sign out
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
