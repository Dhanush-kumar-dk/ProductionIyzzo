/**
 * The two DPDP sign-up choices, used on the "Create account" form and in the post-sign-in prompt:
 *  1. required: 18 or older + agree to the privacy notice and conditions
 *  2. optional, unticked: deal & offer emails (consent must be separate and not bundled)
 */
interface ConsentChecksProps {
  age: boolean;
  marketing: boolean;
  onAge: (v: boolean) => void;
  onMarketing: (v: boolean) => void;
  idPrefix: string;
  /** Show the "required" hint in red after a failed submit. */
  showAgeError?: boolean;
}

const boxClass =
  "mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-ink-300 accent-brand-600 focus:ring-2 focus:ring-brand-500/30";

export default function ConsentChecks({ age, marketing, onAge, onMarketing, idPrefix, showAgeError }: ConsentChecksProps) {
  return (
    <fieldset className="space-y-2.5 text-left">
      <legend className="sr-only">Your consent</legend>
      <label htmlFor={`${idPrefix}-age`} className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-snug text-ink-700">
        <input
          id={`${idPrefix}-age`}
          type="checkbox"
          checked={age}
          onChange={(e) => onAge(e.target.checked)}
          aria-required="true"
          aria-invalid={showAgeError && !age ? true : undefined}
          className={boxClass}
        />
        <span>
          I am <strong>18 or older</strong> and agree to the{" "}
          <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            Privacy notice
          </a>{" "}
          and{" "}
          <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            Conditions of use
          </a>
          . <span className={showAgeError && !age ? "font-semibold text-red-600" : "text-ink-400"}>(required)</span>
        </span>
      </label>
      <label htmlFor={`${idPrefix}-mkt`} className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-snug text-ink-700">
        <input
          id={`${idPrefix}-mkt`}
          type="checkbox"
          checked={marketing}
          onChange={(e) => onMarketing(e.target.checked)}
          className={boxClass}
        />
        <span>
          Email me deals and offers. <span className="text-ink-400">(optional, unsubscribe any time)</span>
        </span>
      </label>
    </fieldset>
  );
}
