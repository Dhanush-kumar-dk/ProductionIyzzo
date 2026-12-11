import { useNavigate } from "react-router-dom";
import TopBar from "./TopBar";
import { useState } from "react";
import LogIn from "./Login";
import Footer from "./Footer";

export default function NotFound() {
  const navigate = useNavigate();
  const [openLogIn, setOpenLogIn] = useState(false);

  return (
    <div className="min-h-screen bg-surface-page flex flex-col font-sans text-ink">
      {openLogIn && (
        <div className="fixed inset-0 backdrop-blur-sm bg-overlay z-modal flex items-center justify-center p-4">
          <LogIn onClose={() => setOpenLogIn(false)} />
        </div>
      )}

      <TopBar openLogIn={() => setOpenLogIn(true)} />

      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full text-center yn-card p-8">
          <div className="yn-display text-brand mb-3 yn-numeral">404</div>
          <h1 className="text-h2 text-ink mb-2">Page not found</h1>
          <p className="text-body text-ink-muted mb-6">
            The product review or buyer guide you&apos;re looking for doesn&apos;t exist or has moved.
          </p>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="yn-btn yn-btn--action w-full"
          >
            Explore active reviews
          </button>
        </div>
      </main>

      <Footer />
    </div>
  );
}
