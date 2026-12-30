"use client";

import { useState, useEffect, useRef } from "react";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

const input =
  "w-full bg-neutral-900 border border-white/20 text-white px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-brand-red transition-colors placeholder-white/20";
const label = "text-white/50 text-xs uppercase tracking-widest block mb-1";

export default function CustomPage() {
  const [preview, setPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function clearPreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreview(null);
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setMessage(null);
    clearPreview();

    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      e.target.value = "";
      setMessage({ ok: false, text: "Only PNG, JPG or WEBP pictures are allowed." });
      return;
    }
    if (file.size > MAX_BYTES) {
      e.target.value = "";
      setMessage({ ok: false, text: "Picture too large. Maximum size is 10MB." });
      return;
    }

    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setPreview(url);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setSending(true);
    setMessage(null);
    try {
      const res = await fetch("/api/custom-requests", {
        method: "POST",
        body: new FormData(form),
      });
      const raw = await res.text();
      let data: { ok?: boolean; error?: string } = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(
          res.ok
            ? "Unexpected response from server"
            : `Could not send your request (HTTP ${res.status})`
        );
      }
      if (!res.ok) throw new Error(data.error || `Could not send your request (HTTP ${res.status})`);
      form.reset();
      if (fileInputRef.current) fileInputRef.current.value = "";
      clearPreview();
      setMessage({ ok: true, text: "Sent! We will contact you on your phone number." });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Something went wrong" });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-brand-black">
      <div className="max-w-xl mx-auto px-4 py-10 sm:py-16">
        <h1 className="font-bebas text-4xl sm:text-6xl text-white tracking-wider">CUSTOM STUDIO</h1>
        <p className="text-white/40 text-sm mt-2 mb-8">Send us your picture and we will get in touch.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="custom-file" className={label}>Your picture (PNG, JPG or WEBP, max 10MB)</label>
            <input
              ref={fileInputRef}
              id="custom-file"
              name="file"
              type="file"
              required
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFile}
              className={input}
            />
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Preview of your picture" className="mt-3 max-h-64 mx-auto" />
            )}
          </div>
          <div>
            <label htmlFor="custom-name" className={label}>Your name</label>
            <input id="custom-name" name="name" type="text" required maxLength={80} className={input} />
          </div>
          <div>
            <label htmlFor="custom-phone" className={label}>Phone number</label>
            <input id="custom-phone" name="phone" type="tel" required placeholder="0712345678" className={input} />
          </div>

          {message && (
            <p role="status" className={`text-sm border px-4 py-3 ${message.ok ? "text-green-400 border-green-500/30" : "text-brand-red border-brand-red/30"}`}>
              {message.text}
            </p>
          )}

          <button type="submit" disabled={sending} className="w-full bg-brand-red hover:bg-red-700 disabled:opacity-50 text-white font-bebas text-2xl tracking-widest py-4 transition-colors">
            {sending ? "SENDING..." : "SEND"}
          </button>
        </form>
      </div>
    </div>
  );
}
