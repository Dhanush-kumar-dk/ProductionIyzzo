import type { ReactNode } from "react";
import TopBar from "../TopBar";
import Footer from "../Footer";

interface SiteLayoutProps {
  children: ReactNode;
  /** Home page passes this so header category links filter the grid in place. */
  onCategorySelect?: (categoryId: string) => void;
  /** Classes for <main>. Default: full width; pages add their own max-width. */
  mainClassName?: string;
}

/**
 * Header + main + footer for every public page.
 * Sign-in and saved-deals overlays come from UIProvider, so pages no longer
 * need their own `openLogIn` state or modal markup.
 *
 * Migrating an existing page:
 *   - delete its `openLogIn` state, <LogIn> overlay, <TopBar> and <Footer>
 *   - wrap the page content in <SiteLayout> … </SiteLayout>
 */
export default function SiteLayout({ children, onCategorySelect, mainClassName = "" }: SiteLayoutProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-surface font-poppins text-ink-900 selection:bg-brand-200">
      <TopBar onCategorySelect={onCategorySelect} />
      <main id="main-content" tabIndex={-1} className={`flex-1 outline-none ${mainClassName}`}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
