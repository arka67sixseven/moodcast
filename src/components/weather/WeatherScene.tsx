"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { SceneParams } from "@/lib/types";
import { SceneRenderer } from "@/lib/scene-renderer";

export interface WeatherSceneHandle {
  /** Export the current scene to a PNG data URL at the given resolution. */
  toDataURL: (width?: number, height?: number) => string;
}

function useReducedMotion() {
  const ref = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    ref.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      ref.current = e.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return ref;
}

export const WeatherScene = forwardRef<WeatherSceneHandle, { params: SceneParams; className?: string }>(
  function WeatherScene({ params, className }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const paramsRef = useRef(params);
    const rendererRef = useRef<SceneRenderer>(new SceneRenderer());
    const reducedRef = useReducedMotion();

    useEffect(() => {
      paramsRef.current = params;
    }, [params]);

    useImperativeHandle(
      ref,
      () => ({
        toDataURL(width = 1200, height = 630) {
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) return "";
          rendererRef.current.exportFrame(ctx, paramsRef.current, width, height);
          return canvas.toDataURL("image/png");
        },
      }),
      [],
    );

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const renderer = rendererRef.current;
      let raf = 0;
      let last = 0;
      let w = 0;
      let h = 0;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        w = rect.width;
        h = rect.height;
        canvas.width = Math.max(1, Math.round(w * dpr));
        canvas.height = Math.max(1, Math.round(h * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderer.seed(paramsRef.current, w, h);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      const frame = (now: number) => {
        const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
        last = now;
        renderer.draw(ctx, dt, now);
        raf = requestAnimationFrame(frame);
      };

      if (!reducedRef.current) {
        renderer.seed(paramsRef.current, w, h);
        raf = requestAnimationFrame(frame);
      } else {
        renderer.exportFrame(ctx, paramsRef.current, w, h);
      }

      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
      };
    }, [reducedRef]);

    return <canvas ref={canvasRef} className={`block h-full w-full ${className ?? ""}`} aria-hidden="true" />;
  },
);