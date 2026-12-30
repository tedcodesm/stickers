"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { CATEGORIES, DEFAULT_PRICE } from "@/lib/catalog";

interface Sticker {
  _id: string;
  title: string;
  description: string;
  category: string;
  image_url: string;
  dimensions: string;
  price: number;
  is_active: boolean;
}

interface CustomRequest {
  _id: string;
  name: string;
  phone: string;
  createdAt: string;
}

interface QueuedFile {
  id: string;
  file: File;
  previewUrl: string;
}

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

async function parseJsonSafe<T>(res: Response): Promise<T & { error?: string }> {
  const raw = await res.text();
  try {
    return (raw ? JSON.parse(raw) : {}) as T & { error?: string };
  } catch {
    throw new Error(`Unexpected server response (HTTP ${res.status})`);
  }
}

export default function AdminStickersPage() {
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [listError, setListError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState(String(DEFAULT_PRICE));
  const [requests, setRequests] = useState<CustomRequest[] | null>(null);
  const [requestsError, setRequestsError] = useState("");
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [ipnBusy, setIpnBusy] = useState(false);
  const [ipnStatus, setIpnStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const queuedRef = useRef<QueuedFile[]>([]);

  useEffect(() => {
    queuedRef.current = queuedFiles;
  }, [queuedFiles]);

  useEffect(() => {
    return () => {
      for (const item of queuedRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const loadStickers = useCallback(async () => {
    setListError("");
    try {
      const res = await fetch("/api/stickers?all=true", { cache: "no-store" });
      const data = await parseJsonSafe<{ stickers?: Sticker[] }>(res);
      if (!res.ok) throw new Error(data.error || `Failed to load stickers (HTTP ${res.status})`);
      setStickers(data.stickers || []);
      setLoaded(true);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Failed to load stickers");
    }
  }, []);

  const loadRequests = useCallback(async () => {
    setRequestsError("");
    try {
      const res = await fetch("/api/custom-requests", { cache: "no-store" });
      const data = await parseJsonSafe<{ requests?: CustomRequest[] }>(res);
      if (!res.ok) throw new Error(data.error || `Failed to load requests (HTTP ${res.status})`);
      setRequests(data.requests || []);
    } catch (err) {
      setRequestsError(err instanceof Error ? err.message : "Failed to load custom requests");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [stickersRes, requestsRes] = await Promise.all([
          fetch("/api/stickers?all=true", { cache: "no-store" }),
          fetch("/api/custom-requests", { cache: "no-store" }),
        ]);
        const stickersData = await parseJsonSafe<{ stickers?: Sticker[] }>(stickersRes);
        const requestsData = await parseJsonSafe<{ requests?: CustomRequest[] }>(requestsRes);
        if (cancelled) return;
        if (!stickersRes.ok) {
          setListError(stickersData.error || `Failed to load stickers (HTTP ${stickersRes.status})`);
        } else {
          setStickers(stickersData.stickers || []);
          setLoaded(true);
        }
        if (!requestsRes.ok) {
          setRequestsError(requestsData.error || `Failed to load requests (HTTP ${requestsRes.status})`);
        } else {
          setRequests(requestsData.requests || []);
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : "Failed to connect to server";
        setListError(msg);
        setRequestsError(msg);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (selected.length === 0) return;

    const valid: QueuedFile[] = [];
    const skipped: string[] = [];

    for (const f of selected) {
      if (!ALLOWED_TYPES.has(f.type)) {
        skipped.push(`${f.name} (unsupported type)`);
        continue;
      }
      if (f.size > MAX_BYTES) {
        skipped.push(`${f.name} (exceeds 10MB)`);
        continue;
      }
      valid.push({
        id: crypto.randomUUID(),
        file: f,
        previewUrl: URL.createObjectURL(f),
      });
    }

    if (valid.length > 0) {
      setQueuedFiles((prev) => [...prev, ...valid]);
    }
    if (skipped.length > 0) {
      setMessage({
        type: "error",
        text: `Skipped ${skipped.length} file(s): ${skipped.join(", ")}`,
      });
    } else {
      setMessage(null);
    }
  }

  function removeQueuedFile(id: string) {
    setQueuedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  function clearQueuedFiles() {
    setQueuedFiles((prev) => {
      for (const item of prev) URL.revokeObjectURL(item.previewUrl);
      return [];
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (queuedFiles.length === 0) {
      setMessage({ type: "error", text: "Please select at least one image file" });
      return;
    }

    const total = queuedFiles.length;
    setSubmitting(true);
    setMessage(null);
    setUploadProgress({ done: 0, total });

    let succeeded = 0;
    const failedItems: QueuedFile[] = [];
    const failedReasons: string[] = [];
    let lastPrice = Number(price) || DEFAULT_PRICE;

    try {
      for (let i = 0; i < queuedFiles.length; i++) {
        const entry = queuedFiles[i];
        try {
          const formData = new FormData();
          formData.append("file", entry.file);
          formData.append("category", category);
          if (title.trim()) formData.append("title", title.trim());
          if (price.trim()) formData.append("price", price.trim());

          const res = await fetch("/api/stickers", { method: "POST", body: formData });
          const data = await parseJsonSafe<{ sticker?: Sticker }>(res);
          if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

          if (data.sticker?.price) lastPrice = data.sticker.price;
          succeeded += 1;
          URL.revokeObjectURL(entry.previewUrl);
        } catch (err) {
          failedItems.push(entry);
          failedReasons.push(
            `${entry.file.name}: ${err instanceof Error ? err.message : "Upload failed"}`
          );
        }
        setUploadProgress({ done: i + 1, total });
      }

      setQueuedFiles(failedItems);
      if (fileInputRef.current) fileInputRef.current.value = "";

      if (failedItems.length === 0) {
        setMessage({
          type: "success",
          text:
            succeeded === 1
              ? `${category} sticker uploaded at KES ${lastPrice}`
              : `${succeeded} ${category} stickers uploaded at KES ${lastPrice} each`,
        });
        setTitle("");
        setPrice(String(DEFAULT_PRICE));
      } else {
        setMessage({
          type: "error",
          text: `Uploaded ${succeeded}/${total}. Failed: ${failedReasons.join("; ")}`,
        });
      }

      if (succeeded > 0) {
        await loadStickers();
      }
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  }

  async function toggleActive(id: string, currentState: boolean) {
    try {
      const res = await fetch(`/api/stickers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !currentState }),
      });
      const data = await parseJsonSafe<{ sticker?: Sticker }>(res);
      if (!res.ok) throw new Error(data.error || `Update failed (HTTP ${res.status})`);
      setStickers((prev) =>
        prev.map((s) => (s._id === id ? { ...s, is_active: !currentState } : s))
      );
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Failed to update sticker");
    }
  }

  async function handleRegisterIpn() {
    setIpnBusy(true);
    setIpnStatus(null);
    try {
      const res = await fetch("/api/pesapal/register-ipn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ipn_notification_type: "GET" }),
      });
      const data = await parseJsonSafe<{ ipn_id?: string; url?: string }>(res);
      if (!res.ok) throw new Error(data.error || `IPN registration failed (HTTP ${res.status})`);
      setIpnStatus({
        type: "success",
        text: `IPN registered: ${data.ipn_id} (${data.url})`,
      });
    } catch (err) {
      setIpnStatus({
        type: "error",
        text: err instanceof Error ? err.message : "IPN registration failed",
      });
    } finally {
      setIpnBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-brand-black">
      {/* Header */}
      <div className="border-b border-white/10 py-8 sm:py-12 bg-neutral-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-brand-red font-bold text-xs uppercase tracking-[0.3em]">
            Admin Panel
          </span>
          <h1 className="font-bebas text-4xl sm:text-5xl text-white tracking-wider mt-1">
            STICKER MANAGEMENT
          </h1>
          <p className="text-white/40 text-sm mt-1">Upload and manage pre-designed stickers</p>
          <div className="flex flex-wrap items-center gap-3 mt-4">
            <a
              href="/admin/orders"
              className="inline-block border border-white/20 hover:border-brand-red text-white text-xs uppercase tracking-wider px-4 py-2 transition-colors"
            >
              View orders →
            </a>
            <button
              type="button"
              onClick={handleRegisterIpn}
              disabled={ipnBusy}
              className="border border-white/20 hover:border-brand-red disabled:opacity-50 text-white/80 hover:text-white text-xs uppercase tracking-wider px-4 py-2 transition-colors"
            >
              {ipnBusy ? "Registering IPN..." : "Register Pesapal IPN"}
            </button>
          </div>
          {ipnStatus && (
            <p
              className={`mt-3 text-xs border px-3 py-2 max-w-2xl break-all ${
                ipnStatus.type === "success"
                  ? "bg-green-900/20 border-green-500/30 text-green-400"
                  : "bg-brand-red/10 border-brand-red/30 text-brand-red"
              }`}
            >
              {ipnStatus.text}
            </p>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 grid lg:grid-cols-2 gap-10 sm:gap-12">
        {/* ── Upload Form ── */}
        <div>
          <h2 className="font-bebas text-3xl text-white tracking-widest mb-6">
            UPLOAD NEW STICKER
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Title */}
            <div>
              <label htmlFor="admin-title" className="text-white/50 text-xs uppercase tracking-widest block mb-1">
                Title (Optional)
              </label>
              <input
                id="admin-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                placeholder="e.g. JDM Drift Cat"
                className="w-full bg-neutral-900 border border-white/20 text-white px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-brand-red transition-colors placeholder-white/20"
              />
            </div>

            {/* Category & Price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="admin-category" className="text-white/50 text-xs uppercase tracking-widest block mb-1">
                  Category *
                </label>
                <select
                  id="admin-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-neutral-900 border border-white/20 text-white px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-brand-red transition-colors"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="admin-price" className="text-white/50 text-xs uppercase tracking-widest block mb-1">
                  Base Price (KES)
                </label>
                <input
                  id="admin-price"
                  type="number"
                  min={1}
                  step="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full bg-neutral-900 border border-white/20 text-white px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-brand-red transition-colors"
                />
              </div>
            </div>

            {/* Image upload (multi-select) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-white/50 text-xs uppercase tracking-widest">
                  Sticker Images * (select one or more)
                </label>
                {queuedFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={clearQueuedFiles}
                    disabled={submitting}
                    className="text-white/40 hover:text-brand-red text-xs uppercase tracking-wider disabled:opacity-50"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <label className="block border-2 border-dashed border-white/20 hover:border-brand-red cursor-pointer p-5 text-center transition-colors">
                <input
                  ref={fileInputRef}
                  id="admin-image"
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                  disabled={submitting}
                />
                {queuedFiles.length > 0 ? (
                  <p className="text-white text-sm font-bold">
                    {queuedFiles.length} image{queuedFiles.length === 1 ? "" : "s"} selected — click to add more
                  </p>
                ) : (
                  <p className="text-white/40 text-sm">
                    Click to select one or more PNG, JPG, or WEBP images (max 10MB each)
                  </p>
                )}
              </label>

              {queuedFiles.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
                  {queuedFiles.map((item) => (
                    <div
                      key={item.id}
                      className="relative aspect-square bg-neutral-800 border border-white/20 overflow-hidden group"
                      title={item.file.name}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="w-full h-full object-contain p-1"
                      />
                      <button
                        type="button"
                        onClick={() => removeQueuedFile(item.id)}
                        disabled={submitting}
                        aria-label={`Remove ${item.file.name}`}
                        className="absolute top-1 right-1 w-6 h-6 bg-black/80 hover:bg-brand-red text-white text-xs font-bold flex items-center justify-center rounded-full disabled:opacity-40"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Progress bar */}
            {uploadProgress && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-white/60">
                  <span>Uploading to {category}...</span>
                  <span>
                    {uploadProgress.done} / {uploadProgress.total}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full bg-brand-red transition-all duration-200"
                    style={{
                      width: `${Math.round(
                        (uploadProgress.done / Math.max(1, uploadProgress.total)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Message */}
            {message && (
              <div
                className={`px-4 py-3 text-sm font-medium border break-words ${
                  message.type === "success"
                    ? "bg-green-900/20 border-green-500/30 text-green-400"
                    : "bg-brand-red/10 border-brand-red/30 text-brand-red"
                }`}
              >
                {message.text}
              </div>
            )}

            <button
              id="admin-submit-btn"
              type="submit"
              disabled={submitting}
              className="w-full bg-brand-red hover:bg-red-700 disabled:opacity-50 text-white font-bebas text-xl tracking-widest py-4 transition-colors"
            >
              {submitting && uploadProgress
                ? `UPLOADING ${uploadProgress.done} OF ${uploadProgress.total}...`
                : queuedFiles.length > 1
                  ? `UPLOAD ${queuedFiles.length} STICKERS`
                  : "UPLOAD STICKER"}
            </button>
          </form>
        </div>

        {/* ── Sticker List ── */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-bebas text-3xl text-white tracking-widest">
              MANAGE STICKERS
            </h2>
            <button
              id="load-stickers-btn"
              onClick={loadStickers}
              className="border border-white/20 hover:border-brand-red text-white/60 hover:text-white text-xs uppercase tracking-wider px-4 py-2 transition-colors"
            >
              {loaded ? "↻ Refresh" : "Load"}
            </button>
          </div>

          {listError && (
            <div className="mb-4 px-4 py-3 text-sm bg-brand-red/10 border border-brand-red/30 text-brand-red">
              {listError}
            </div>
          )}

          {!loaded ? (
            <div className="bg-neutral-900 border border-white/10 p-12 text-center">
              <p className="text-white/30 text-sm">Click &quot;Load&quot; to view all stickers</p>
            </div>
          ) : stickers.length === 0 ? (
            <div className="bg-neutral-900 border border-white/10 p-12 text-center">
              <p className="text-white/30 text-sm">No stickers uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[700px] overflow-y-auto pr-1">
              {stickers.map((s) => (
                <div
                  key={s._id}
                  className={`flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4 bg-neutral-900 border p-3 transition-colors ${
                    s.is_active ? "border-white/10" : "border-white/5 opacity-50"
                  }`}
                >
                  <div className="relative w-14 h-14 bg-neutral-800 flex-shrink-0">
                    <Image
                      src={s.image_url}
                      alt={s.title || `${s.category} sticker`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-bold text-sm truncate">{s.title || `${s.category} Sticker`}</p>
                    <p className="text-white/40 text-xs">
                      {s.category} · {s.dimensions} · KES {s.price}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 ${
                        s.is_active ? "bg-green-900/40 text-green-400" : "bg-neutral-800 text-white/30"
                      }`}
                    >
                      {s.is_active ? "Active" : "Hidden"}
                    </span>
                    <button
                      id={`toggle-${s._id}`}
                      onClick={() => toggleActive(s._id, s.is_active)}
                      className="border border-white/20 hover:border-brand-red text-white/50 hover:text-white text-xs px-2 py-1 transition-colors"
                    >
                      Toggle
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Custom requests ── */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-bebas text-3xl text-white tracking-widest">CUSTOM REQUESTS</h2>
            <button
              onClick={loadRequests}
              className="border border-white/20 hover:border-brand-red text-white/60 hover:text-white text-xs uppercase tracking-wider px-4 py-2 transition-colors"
            >
              {requests ? "↻ Refresh" : "Load"}
            </button>
          </div>
          {requestsError && (
            <div className="mb-4 px-4 py-3 text-sm bg-brand-red/10 border border-brand-red/30 text-brand-red">
              {requestsError}
            </div>
          )}
          {requests?.length === 0 && <p className="text-white/30 text-sm">No requests yet</p>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {requests?.map((r) => (
              <div key={r._id} className="bg-neutral-900 border border-white/10 p-3">
                <a href={`/api/custom-requests/${r._id}/image`} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/custom-requests/${r._id}/image`} alt={`Picture from ${r.name}`} className="w-full h-48 object-contain bg-neutral-800" />
                </a>
                <p className="text-white font-bold text-sm mt-2">{r.name}</p>
                <a href={`tel:${r.phone}`} className="text-brand-red text-sm">{r.phone}</a>
                <p className="text-white/30 text-xs">{new Date(r.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
