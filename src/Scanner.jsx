import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
export default function Scanner({ onRead, paused }) {
  const ref = useRef(),
    active = useRef(),
    callback = useRef(),
    last = useRef("");
  const [error, fail] = useState(""),
    [version, restart] = useState(0),
    [ready, show] = useState(false);
  active.current = !paused;
  callback.current = onRead;
  useEffect(() => {
    const video = ref.current;
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d", { willReadFrequently: true });
    let disposed = false,
      stream,
      timer;
    function stop() {
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
    function problem(text) {
      if (disposed) return;
      stop();
      show(false);
      fail(text);
    }
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          return problem(
            "Camera unavailable. Use HTTPS and a browser with camera support.",
          );
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
          },
          audio: false,
        });
        if (disposed) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.getVideoTracks()[0].onended = () =>
          problem("Camera disconnected.");
        video.srcObject = stream;
        await video.play();
        if (disposed) return;
        show(true);
        tick();
      } catch {
        problem(
          "Could not start the camera. Allow access in your browser and close other camera apps.",
        );
      }
    }
    function tick() {
      if (disposed) return;
      if (active.current && !document.hidden && video.readyState >= 2) {
        const w = video.videoWidth,
          h = video.videoHeight,
          d = Math.min(w, h),
          n = Math.min(640, d);
        if (n) {
          if (canvas.width !== n) canvas.width = canvas.height = n;
          ctx.drawImage(video, (w - d) / 2, (h - d) / 2, d, d, 0, 0, n, n);
          const result = jsQR(ctx.getImageData(0, 0, n, n).data, n, n, {
            inversionAttempts: "dontInvert",
          });
          if (!result) last.current = "";
          else if (result.data && result.data !== last.current) {
            last.current = result.data;
            active.current = false;
            callback.current(result.data);
          }
        }
      }
      timer = setTimeout(tick, 160);
    }
    start();
    return () => {
      disposed = true;
      stop();
    };
  }, [version]);
  return (
    <div className="view">
      <video ref={ref} muted playsInline aria-label="Dinner pass camera" />
      {error ? (
        <div className="problem">
          <p>{error}</p>
          <button
            onClick={() => {
              fail("");
              restart((v) => v + 1);
            }}
          >
            Retry camera
          </button>
        </div>
      ) : ready ? (
        <div className="frame">
          <i />
          <i />
          <i />
          <i />
        </div>
      ) : (
        <span>Starting camera…</span>
      )}
    </div>
  );
}
