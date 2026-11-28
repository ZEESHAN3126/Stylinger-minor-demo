import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, GlassCard } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CatalogProductCard } from "@/components/site/catalog-product-card";
import { catalogProduct, resolveQr, type CatalogProduct, type QrResult } from "@/lib/api";
import { errorToast } from "@/components/site/shared-pages";

export const Route = createFileRoute("/app/scanner")({
  head: () => ({ meta: [{ title: "QR scanner — Stylinger" }] }),
  component: Scanner,
});

const MESSAGES: Record<string, string> = {
  not_recognized: "This code is not recognized.",
  store_not_available: "This store is not available.",
  product_not_available: "This product is not available.",
};

type CameraState = "idle" | "requesting" | "scanning" | "denied" | "unavailable";

/**
 * FR-055..061, FR-166, FR-171. Camera scanning requests permission before reading frames and feeds
 * the same secure resolveQr lookup as manual entry. A scan only shows information, never a purchase.
 */
function Scanner() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<QrResult | null>(null);
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<number>(0);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const lookupCode = useCallback(async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setBusy(true);
    setProduct(null);
    try {
      const r = await resolveQr(trimmed);
      setResult(r);
      if (r.result === "product") {
        setProduct(await catalogProduct(r.store_id, r.sku));
        toast.success("Product QR code recognized.");
      } else if (r.result === "store") {
        toast.success("Store QR code recognized.");
      }
    } catch (err) {
      errorToast(err);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  useEffect(() => {
    if (cameraState !== "scanning") return;
    let active = true;

    const tick = (now: number) => {
      if (!active) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (
        video &&
        canvas &&
        video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA &&
        now - lastScanRef.current >= 90
      ) {
        lastScanRef.current = now;
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (vw > 0 && vh > 0) {
          const scale = Math.min(1, 720 / Math.max(vw, vh));
          const w = Math.max(1, Math.floor(vw * scale));
          const h = Math.max(1, Math.floor(vh * scale));
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, w, h);
            const img = ctx.getImageData(0, 0, w, h);
            const decoded = jsQR(img.data, w, h, { inversionAttempts: "attemptBoth" });
            if (decoded?.data) {
              const scanned = decoded.data.trim();
              if (scanned) {
                stopCamera();
                setCameraState("idle");
                setCameraMessage(null);
                setCode(scanned);
                void lookupCode(scanned);
                return;
              }
            }
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [cameraState, lookupCode, stopCamera]);

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState("unavailable");
      setCameraMessage(
        "Camera access is not supported in this browser or context. Enter the code manually below.",
      );
      return;
    }
    stopCamera();
    setCameraState("requesting");
    setCameraMessage("Requesting camera permission…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraState("scanning");
      setCameraMessage("Point your camera at a Stylinger QR code.");
    } catch (err) {
      stopCamera();
      const name = err instanceof DOMException ? err.name : "";
      if (
        name === "NotAllowedError" ||
        name === "PermissionDeniedError" ||
        name === "SecurityError"
      ) {
        setCameraState("denied");
        setCameraMessage(
          "Camera permission was denied. Allow camera access in your browser settings to scan, or enter the code manually below.",
        );
      } else {
        setCameraState("unavailable");
        setCameraMessage("No usable camera was found. Enter the QR code manually below.");
      }
    }
  }

  function handleStopCamera() {
    stopCamera();
    setCameraState("idle");
    setCameraMessage(null);
  }

  async function resolve(e: React.FormEvent) {
    e.preventDefault();
    await lookupCode(code);
  }

  return (
    <>
      <PageHeader
        eyebrow="In store"
        title="QR scanner"
        description="Point your camera at a Stylinger QR code, or enter the code manually below."
      />
      <div className="grid max-w-2xl gap-6">
        <GlassCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium">Camera scan</div>
              <p className="text-xs text-muted-foreground">
                Point your camera at a product or store QR code. Permission is requested when you
                start.
              </p>
            </div>
            {cameraState === "scanning" || cameraState === "requesting" ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleStopCamera}
                className="rounded-full border border-hairline"
              >
                <CameraOff className="mr-1.5 h-4 w-4" /> Stop camera
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={startCamera}
                className="rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
              >
                <Camera className="mr-1.5 h-4 w-4" /> Start camera
              </Button>
            )}
          </div>

          <div
            className={
              cameraState === "scanning"
                ? "relative overflow-hidden rounded-xl border border-hairline bg-black/70"
                : "hidden"
            }
          >
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="aspect-video w-full object-cover"
              aria-label="Live QR camera preview"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="h-44 w-44 rounded-2xl border-2 border-emerald/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]" />
            </div>
          </div>
          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

          {cameraMessage && (
            <p
              role="status"
              aria-live="polite"
              className={
                cameraState === "denied" || cameraState === "unavailable"
                  ? "text-xs text-amber-400"
                  : "text-xs text-muted-foreground"
              }
            >
              {cameraMessage}
            </p>
          )}
        </GlassCard>

        <GlassCard>
          <form onSubmit={resolve} className="space-y-3">
            <Label htmlFor="qr-code">Manual code entry</Label>
            <Input
              id="qr-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="STYLINGER:PRODUCT:…"
            />
            <Button
              type="submit"
              disabled={busy || !code.trim()}
              className="rounded-full bg-emerald text-emerald-foreground"
            >
              {busy ? "Checking…" : "Look up"}
            </Button>
          </form>
        </GlassCard>
      </div>
      <div className="mt-6 max-w-2xl" aria-live="polite">
        {result && result.result in MESSAGES && (
          <GlassCard className="text-sm">{MESSAGES[result.result]}</GlassCard>
        )}
        {result?.result === "store" && (
          <GlassCard className="flex items-center justify-between text-sm">
            <span>Store found.</span>
            <Button asChild size="sm" className="rounded-full bg-emerald text-emerald-foreground">
              <Link to="/app/catalog" search={{ store: result.store_id }}>
                View products
              </Link>
            </Button>
          </GlassCard>
        )}
        {product && <CatalogProductCard p={product} />}
      </div>
    </>
  );
}
