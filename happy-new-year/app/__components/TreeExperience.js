"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Countdown from "./Countdown";
import ChristmasTree from "./ChristmasTree";
import WishModal from "./WishModal";
import { useAuth } from "./auth/AuthProvider";
import SignOutButton from "./SignOutButton";

export default function TreeExperience({
  tree,
  count,
  isUnlocked,
  unlockAt,
  messages = [],
  owner = false,
  onRefresh,
}) {
  const auth = useAuth();
  const soundRef = useRef(null);
  const [selected, setSelected] = useState(null);
  const [wishOpen, setWishOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [soundError, setSoundError] = useState("");
  const [copyStatus, setCopyStatus] = useState("idle");
  const [optimisticCountDelta, setOptimisticCountDelta] = useState(0);
  const optimisticWishRef = useRef(false);
  const shownCount = Math.max(0, count + optimisticCountDelta);
  const authenticated = auth.status === "authenticated";
  const interactive = authenticated;
  const message =
    authenticated && owner && selected !== null ? messages[selected] : null;
  const canReveal = authenticated && owner && isUnlocked && message;

  useEffect(() => {
    if (auth.status === "loading") return;
    const sound = soundRef.current;
    if (!sound) return;

    let active = true;
    sound
      .play()
      .then(() => {
        if (active) {
          setSoundOn(true);
          setSoundError("");
        }
      })
      .catch(() => {
        if (active) {
          setSoundError("Autoplay was blocked. Click the sound button to start.");
        }
      });

    return () => {
      active = false;
      sound.pause();
    };
  }, [auth.status]);

  const toggleSound = async () => {
    const sound = soundRef.current;
    if (!sound) return;

    if (soundOn) {
      sound.pause();
      setSoundOn(false);
      setSoundError("");
      return;
    }

    try {
      await sound.play();
      setSoundOn(true);
      setSoundError("");
    } catch {
      setSoundError("Sound could not be played. Please try again.");
    }
  };

  const copyPublicLink = async () => {
    setCopyStatus("copying");
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable.");
      }
      const publicUrl = new URL(
        `/t/${encodeURIComponent(tree.slug)}`,
        window.location.origin,
      );
      await navigator.clipboard.writeText(publicUrl.toString());
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
  };

  if (auth.status === "loading") {
    return (
      <main className="grid min-h-screen place-items-center px-4 py-12">
        <div
          className="h-[min(74vh,720px)] w-full max-w-6xl animate-pulse rounded-3xl bg-white/45"
          role="status"
          aria-label="Checking your sign-in before loading the tree"
        />
      </main>
    );
  }

  return (
    <main className="tree-experience">
      <header className="tree-header">
        <Link href="/" className="brand">
          New Year <span>✦</span>
        </Link>
        <div className="tree-header-actions">
          <div>
            <strong>{shownCount}</strong>{" "}
            {shownCount === 1 ? "wish" : "wishes"} received
          </div>
          <button
            className="tree-sound-toggle"
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
            aria-pressed={soundOn}
          >
            <span aria-hidden="true">{soundOn ? "♫" : "♪"}</span>
            Sound {soundOn ? "on" : "off"}
          </button>
          {soundError && (
            <span className="tree-sound-error" role="status">
              {soundError}
            </span>
          )}
        </div>
        {authenticated && (
          <SignOutButton
            compact
            onSignedOut={() => {
              setSelected(null);
              setWishOpen(false);
            }}
          />
        )}
      </header>
      <section className="tree-hero">
        <div className="tree-copy">
          <p className="eyebrow">Christmas & New Year wishes</p>
          <h1>
            {tree.displayName}&apos;s
            <br />
            <em>memory tree</em>
          </h1>
          <p>
            {tree.greetingMessage ||
              "A little place for warm wishes, held until the New Year."}
          </p>
          {!isUnlocked && (
            <>
              <p className="lock-copy">
                Every envelope stays sealed until New Year&apos;s Day.
              </p>
              <Countdown unlockAt={unlockAt} />
            </>
          )}
          {owner && (
            <div className="tree-share-actions">
              <a
                className="share-link"
                href={`/t/${tree.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                Preview public tree ↗
              </a>
              <button
                className="tree-copy-link"
                type="button"
                onClick={copyPublicLink}
                disabled={copyStatus === "copying"}
              >
                {copyStatus === "copied"
                  ? "Copied!"
                  : copyStatus === "copying"
                    ? "Copying…"
                    : "Copy public link"}
              </button>
              {copyStatus === "error" && (
                <span className="tree-copy-status" role="status">
                  Could not copy the link. Check clipboard permissions and try
                  again.
                </span>
              )}
            </div>
          )}
          {!owner && (
            <div className="mt-6 grid justify-items-center gap-2">
              <button
                className="festive-button"
                type="button"
                onClick={() => setWishOpen(true)}
              >
                Send a wish
              </button>
              <p className="text-sm text-slate-600">
                No account is needed to leave a wish.
              </p>
              <Link className="tree-create-link" href="/tree/new">
                Create your own tree
              </Link>
            </div>
          )}
        </div>
        <div className="tree-shell">
          <ChristmasTree
            count={shownCount}
            onEnvelope={interactive ? setSelected : undefined}
            interactive={interactive}
            treeConfig={tree.treeConfig}
          />
        </div>
      </section>
      {shownCount === 0 && (
        <section className="empty-tree">
          <b>✧</b>
          <h2>Your tree is waiting for its first wish.</h2>
          <p>
            {owner
              ? "Share your public link so friends can leave something beautiful."
              : "Be the first person to hang a wish here."}
          </p>
        </section>
      )}
      {authenticated && selected !== null && (
        <div className="modal-backdrop" role="presentation">
          <section
            className={`wish-modal message-card ${canReveal ? "is-revealed" : "is-locked"}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="message-title"
          >
            <button
              className="modal-close"
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              ×
            </button>
            <div className="falling-envelope">✉</div>
            {canReveal ? (
              <>
                <p className="eyebrow">A wish revealed</p>
                <h2 id="message-title">{message.content}</h2>
                <p className="message-sender">
                  —{" "}
                  {message.senderType === "named"
                    ? message.senderName
                    : "Anonymous"}
                </p>
                <div className="message-nav">
                  <button
                    onClick={() => setSelected((selected - 1 + shownCount) % shownCount)}
                  >
                    Previous
                  </button>
                  <button
                    onClick={() =>
                      setSelected((selected + 1) % shownCount)
                    }
                  >
                    Next
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="eyebrow">A sealed memory</p>
                <h2 id="message-title">Someone left you a special wish.</h2>
                <p>
                  Your Christmas memories will be revealed on New Year&apos;s
                  Day.
                </p>
                <Countdown unlockAt={unlockAt} />
              </>
            )}
          </section>
        </div>
      )}
      {!owner && wishOpen && (
        <WishModal
          slug={tree.slug}
          onClose={() => setWishOpen(false)}
          onOptimisticSend={() => {
            optimisticWishRef.current = true;
            setOptimisticCountDelta((current) => current + 1);
          }}
          onSendFailed={() => {
            if (!optimisticWishRef.current) return;
            optimisticWishRef.current = false;
            setOptimisticCountDelta((current) => Math.max(0, current - 1));
          }}
          onSent={() => {
            optimisticWishRef.current = false;
            setOptimisticCountDelta(0);
            setWishOpen(false);
            onRefresh?.();
          }}
        />
      )}
      <audio
        ref={soundRef}
        src="/merry-christmas-sound.mp3"
        loop
        preload="none"
        onPause={() => setSoundOn(false)}
      />
    </main>
  );
}
