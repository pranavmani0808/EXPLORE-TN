import { useEffect, useRef } from "react";

/**
 * Soft drifting light particles behind the home hero (three.js).
 * Loaded after mount, paused when off screen or the tab is hidden, skipped for reduced motion.
 */
export function HeroParticles({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    if (!host || saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let disposed = false;
    let cleanup = () => {};
    let idleId: number | undefined;
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;

    const startParticles = () => {
      if (disposed) return;
      import("three").then((THREE) => {
      if (disposed) return;
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      host.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
      camera.position.z = 30;

      const COUNT = window.innerWidth < 768 ? 70 : 160;
      const positions = new Float32Array(COUNT * 3);
      const speeds = new Float32Array(COUNT);
      for (let i = 0; i < COUNT; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 70;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
        speeds[i] = 0.4 + Math.random() * 0.8;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

      // Round, soft-edged dot drawn once on a canvas.
      const dot = document.createElement("canvas");
      dot.width = dot.height = 64;
      const ctx = dot.getContext("2d")!;
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      const texture = new THREE.CanvasTexture(dot);

      const material = new THREE.PointsMaterial({
        size: 0.9,
        map: texture,
        color: 0x38bdf8, // sky-400, the site's accent
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      });
      const points = new THREE.Points(geometry, material);
      scene.add(points);

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      let pointerX = 0;
      let pointerY = 0;
      const onPointer = (e: PointerEvent) => {
        pointerX = e.clientX / window.innerWidth - 0.5;
        pointerY = e.clientY / window.innerHeight - 0.5;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });

      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        if (entry) visible = entry.isIntersecting;
      });
      io.observe(host);

      const clock = new THREE.Clock();
      renderer.setAnimationLoop(() => {
        if (!visible || document.hidden) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        const posAttr = geometry.attributes["position"];
        if (!posAttr) return;
        const pos = posAttr.array as Float32Array;
        for (let i = 0; i < COUNT; i++) {
          const idx = i * 3 + 1;
          const next = (pos[idx] ?? 0) + (speeds[i] ?? 0) * dt;
          pos[idx] = next > 20 ? -20 : next;
        }
        posAttr.needsUpdate = true;
        // Gentle parallax toward the pointer.
        points.rotation.y += (pointerX * 0.25 - points.rotation.y) * 0.03;
        points.rotation.x += (pointerY * 0.15 - points.rotation.x) * 0.03;
        renderer.render(scene, camera);
      });

      cleanup = () => {
        renderer.setAnimationLoop(null);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onPointer);
        geometry.dispose();
        material.dispose();
        texture.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
      });
    };

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(startParticles, { timeout: 600 });
    } else {
      fallbackTimer = setTimeout(startParticles, 200);
    }

    return () => {
      disposed = true;
      if (idleId !== undefined && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== undefined) clearTimeout(fallbackTimer);
      cleanup();
    };
  }, []);

  // Fade out toward the edges so the dots never crowd the nav or the next section.
  return (
    <div
      ref={hostRef}
      aria-hidden
      className={`pointer-events-none [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_80%)] ${className}`}
    />
  );
}
