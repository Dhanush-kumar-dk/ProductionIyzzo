import type { ComponentType, SVGProps } from "react";
import {
  BeakerIcon,
  UserGroupIcon,
  ClockIcon,
  NoSymbolIcon,
  BellAlertIcon,
} from "@heroicons/react/24/outline";

const POINTS: { Icon: ComponentType<SVGProps<SVGSVGElement>>; strong: string; rest: string }[] = [
  { Icon: BeakerIcon, strong: "Tested", rest: "on real specs" },
  { Icon: UserGroupIcon, strong: "Named", rest: "human editors" },
  { Icon: NoSymbolIcon, strong: "Zero", rest: "sponsored rankings" },
  { Icon: ClockIcon, strong: "Prices", rest: "with an “as of” date" },
  { Icon: BellAlertIcon, strong: "WhatsApp", rest: "price-drop alerts" },
];

/** Row of value-prop pills under the hero. Scrolls sideways on small screens, wraps and centres on wide ones. */
export default function ValueStrip() {
  return (
    <ul
      aria-label="Why Yearnit"
      className="-mx-3 flex gap-2 overflow-x-auto px-3 py-0.5 font-poppins scrollbar-none touch-scroll sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:justify-center lg:px-0"
    >
      {POINTS.map(({ Icon, strong, rest }) => (
        <li
          key={strong}
          className="flex flex-shrink-0 items-center gap-2 rounded-full border border-yn-line bg-white py-1.5 pl-1.5 pr-4 text-sm text-yn-muted"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-yn-tint text-yn-action">
            <Icon className="h-4 w-4 stroke-2" aria-hidden="true" />
          </span>
          <span className="whitespace-nowrap">
            <strong className="font-semibold text-yn-ink">{strong}</strong> {rest}
          </span>
        </li>
      ))}
    </ul>
  );
}
