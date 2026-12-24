"use client";

import { useState } from "react";

export default function WishModal({
  slug,
  onClose,
  onSent,
  onOptimisticSend,
  onSendFailed,
}) {
  const [senderType, setSenderType] = useState("anonymous");
  const [content, setContent] = useState("");
  const [senderName, setSenderName] = useState("");
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setStatus("");
    onOptimisticSend?.();
    try {
      const response = await fetch(
        `/api/trees/${encodeURIComponent(slug)}/wishes`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ content, senderType, senderName }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        onSendFailed?.();
        setStatus(result.message || result.error || "Your wish could not be sent. Please try again.");
        return;
      }
      onSent?.(result);
    } catch {
      onSendFailed?.();
      setStatus("The network request failed. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="wish-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wish-title"
      >
        <button
          className="modal-close"
          onClick={onClose}
          aria-label="Close"
          type="button"
        >
          ×
        </button>
        <p className="eyebrow">A little magic</p>
        <h2 id="wish-title">Leave a New Year wish</h2>
        <form onSubmit={submit}>
            <textarea
              value={content}
              maxLength={500}
              required
              disabled={pending}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write something warm…"
              aria-label="Your wish"
            />
            <small>{content.length}/500</small>
            <div className="sender-choice">
              <label>
                <input
                  type="radio"
                  name="senderType"
                  checked={senderType === "anonymous"}
                  disabled={pending}
                  onChange={() => setSenderType("anonymous")}
                />{" "}
                Anonymous
              </label>
              <label>
                <input
                  type="radio"
                  name="senderType"
                  checked={senderType === "named"}
                  disabled={pending}
                  onChange={() => setSenderType("named")}
                />{" "}
                With my name
              </label>
            </div>
            {senderType === "named" && (
              <input
                value={senderName}
                maxLength={50}
                required
                disabled={pending}
                onChange={(event) => setSenderName(event.target.value)}
                placeholder="Your name"
                aria-label="Your name"
              />
            )}
            <button
              className="festive-button"
              type="submit"
              disabled={pending}
            >
              {pending ? "Sending…" : status ? "Retry sending" : "Seal my wish"}
            </button>
            {status && (
              <p role="alert" className="form-status">
                {status}
              </p>
            )}
        </form>
      </section>
    </div>
  );
}
