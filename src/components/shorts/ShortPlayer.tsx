"use client";

// One embedded player per platform behind a common API, so the feed can read the
// current time (to sync our bilingual subtitles) and seek / play / pause / change speed.
// Uses only each platform's official embed player and its postMessage / JS API.

import { useEffect, useLayoutEffect, useRef } from "react";
import type { ShortPlatform } from "@/lib/shorts/types";

export type PlayerApi = {
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  /** Not every platform supports it; returns false when it is ignored. */
  setRate(rate: number): boolean;
  toggle(): void;
};

type Props = {
  platform: ShortPlatform;
  videoId: string;
  title: string;
  onReady: (api: PlayerApi) => void;
  onTime: (seconds: number) => void;
  onPlaying: (playing: boolean) => void;
};

/** Ref that always holds the latest callbacks, so effects need not re-subscribe when they change. */
function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

// ---------- YouTube IFrame API ----------

type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(s: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  setPlaybackRate(r: number): void;
  unloadModule?(m: string): void;
  destroy(): void;
};
type YTNamespace = { Player: new (el: HTMLElement, opts: unknown) => YTPlayer };

let ytApi: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  const w = window as unknown as { YT?: YTNamespace & { loaded?: number }; onYouTubeIframeAPIReady?: () => void };
  if (w.YT?.Player) return Promise.resolve(w.YT);
  ytApi ??= new Promise((resolve) => {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(w.YT!);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    document.head.appendChild(s);
  });
  return ytApi;
}

function YouTube({ videoId, onReady, onTime, onPlaying }: Omit<Props, "platform" | "title">) {
  const host = useRef<HTMLDivElement>(null);
  const cb = useLatest({ onReady, onTime, onPlaying });

  useEffect(() => {
    let player: YTPlayer | null = null;
    let timer: number | undefined;
    let cancelled = false;
    const mount = document.createElement("div");
    host.current!.appendChild(mount);

    loadYouTubeApi().then((YT) => {
      if (cancelled) return;
      player = new YT.Player(mount, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        width: "100%",
        height: "100%",
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3,
          cc_load_policy: 0,
          fs: 0,
          hl: "en",
        },
        events: {
          onReady: () => {
            if (cancelled || !player) return;
            // Our own bilingual subtitles replace YouTube's captions.
            try {
              player.unloadModule?.("captions");
            } catch {}
            const p = player;
            cb.current.onReady({
              play: () => p.playVideo(),
              pause: () => p.pauseVideo(),
              seek: (s) => p.seekTo(s, true),
              setRate: (r) => (p.setPlaybackRate(r), true),
              toggle: () => (p.getPlayerState() === 1 ? p.pauseVideo() : p.playVideo()),
            });
            p.playVideo();
            timer = window.setInterval(() => {
              const t = p.getCurrentTime?.();
              if (typeof t === "number") cb.current.onTime(t);
            }, 200);
          },
          onStateChange: (e: { data: number }) => {
            if (!player) return;
            if (e.data === 0) {
              // ENDED: loop like a short-video app.
              player.seekTo(0, true);
              player.playVideo();
            }
            if (e.data === 1) {
              try {
                player.unloadModule?.("captions");
              } catch {}
            }
            cb.current.onPlaying(e.data === 1);
          },
        },
      });
    });

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      try {
        player?.destroy();
      } catch {}
      mount.remove();
    };
  }, [videoId, cb]);

  return <div ref={host} className="absolute inset-0 [&>div]:h-full [&_iframe]:h-full [&_iframe]:w-full" />;
}

// ---------- TikTok embed player v1 (postMessage) ----------

function TikTok({ videoId, title, onReady, onTime, onPlaying }: Omit<Props, "platform">) {
  const frame = useRef<HTMLIFrameElement>(null);
  const cb = useLatest({ onReady, onTime, onPlaying });
  const playing = useRef(false);

  useEffect(() => {
    const send = (type: string, value?: unknown) =>
      frame.current?.contentWindow?.postMessage({ type, value, "x-tiktok-player": true }, "https://www.tiktok.com");
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      let d = e.data as { type?: string; value?: unknown } | string;
      if (typeof d === "string") {
        try {
          d = JSON.parse(d);
        } catch {
          return;
        }
      }
      if (typeof d !== "object" || !d) return;
      if (d.type === "onPlayerReady") {
        cb.current.onReady({
          play: () => send("play"),
          pause: () => send("pause"),
          seek: (s) => send("seekTo", s),
          setRate: () => false,
          toggle: () => send(playing.current ? "pause" : "play"),
        });
        send("unMute");
        send("play");
      } else if (d.type === "onCurrentTime") {
        const v = d.value as { currentTime?: number } | undefined;
        if (typeof v?.currentTime === "number") cb.current.onTime(v.currentTime);
      } else if (d.type === "onStateChange") {
        // -1 init, 0 ended, 1 playing, 2 paused, 3 buffering
        playing.current = d.value === 1;
        cb.current.onPlaying(playing.current);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [videoId, cb]);

  const params = "autoplay=1&loop=1&controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=0&timestamp=0&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0";
  return (
    <iframe
      ref={frame}
      title={title}
      src={`https://www.tiktok.com/player/v1/${videoId}?${params}`}
      allow="autoplay; encrypted-media; picture-in-picture"
      className="absolute inset-0 h-full w-full border-0"
    />
  );
}

// ---------- Vimeo (postMessage) ----------

function Vimeo({ videoId, title, onReady, onTime, onPlaying }: Omit<Props, "platform">) {
  const frame = useRef<HTMLIFrameElement>(null);
  const cb = useLatest({ onReady, onTime, onPlaying });
  const playing = useRef(false);

  useEffect(() => {
    const send = (method: string, value?: unknown) =>
      frame.current?.contentWindow?.postMessage(JSON.stringify({ method, value }), "https://player.vimeo.com");
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      let d: { event?: string; data?: { seconds?: number } };
      try {
        d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (d?.event === "ready") {
        for (const ev of ["timeupdate", "play", "pause"]) send("addEventListener", ev);
        cb.current.onReady({
          play: () => send("play"),
          pause: () => send("pause"),
          seek: (s) => send("setCurrentTime", s),
          setRate: (r) => (send("setPlaybackRate", r), true),
          toggle: () => send(playing.current ? "pause" : "play"),
        });
      } else if (d?.event === "timeupdate" && typeof d.data?.seconds === "number") {
        cb.current.onTime(d.data.seconds);
      } else if (d?.event === "play" || d?.event === "pause") {
        playing.current = d.event === "play";
        cb.current.onPlaying(playing.current);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [videoId, cb]);

  return (
    <iframe
      ref={frame}
      title={title}
      src={`https://player.vimeo.com/video/${videoId}?autoplay=1&loop=1&playsinline=1&texttrack=false&dnt=1`}
      allow="autoplay; fullscreen; picture-in-picture"
      className="absolute inset-0 h-full w-full border-0"
    />
  );
}

export function ShortPlayer(props: Props) {
  if (props.platform === "tiktok") return <TikTok {...props} />;
  if (props.platform === "vimeo") return <Vimeo {...props} />;
  return <YouTube {...props} />;
}

export function posterUrl(platform: ShortPlatform, videoId: string): string | null {
  return platform === "youtube" ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
}
