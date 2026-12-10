"use client";

import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { formatDuration } from "@/lib/utils";

interface VideoPlayerProps {
  videoId: string;
  streamUrl: string;
  startPosition?: number;
  watermarkText?: string;
  title: string;
}

export default function VideoPlayer({
  videoId,
  streamUrl,
  startPosition = 0,
  watermarkText,
  title,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [qualities, setQualities] = useState<string[]>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1);

  const hlsRef = useRef<Hls | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedTimeRef = useRef<number>(0);

  // Setup HLS / Video
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (Hls.isSupported() && streamUrl.includes(".m3u8")) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });

      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
        setIsBuffering(false);
        const levels = data.levels.map((lvl) => `${lvl.height}p`);
        setQualities(levels);

        if (startPosition > 0) {
          video.currentTime = startPosition;
        }
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              break;
          }
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamUrl;
      video.addEventListener("loadedmetadata", () => {
        setIsBuffering(false);
        if (startPosition > 0) {
          video.currentTime = startPosition;
        }
      });
    } else {
      video.src = streamUrl;
      setIsBuffering(false);
      if (startPosition > 0) {
        video.currentTime = startPosition;
      }
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
    };
  }, [streamUrl, startPosition]);

  // Periodic progress saving (every 10s)
  useEffect(() => {
    const interval = setInterval(() => {
      const current = Math.floor(currentTime);
      if (current > 0 && Math.abs(current - lastSavedTimeRef.current) >= 10) {
        lastSavedTimeRef.current = current;
        fetch(`/api/videos/${videoId}/progress`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ positionSeconds: current }),
        }).catch(() => {});
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [currentTime, videoId]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const time = parseFloat(e.target.value);
    video.currentTime = time;
    setCurrentTime(time);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const val = parseFloat(e.target.value);
    video.volume = val;
    setVolume(val);
    setIsMuted(val === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const changePlaybackRate = (rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
    setShowSettings(false);
  };

  const changeQuality = (levelIndex: number) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
      setCurrentQuality(levelIndex);
      setShowSettings(false);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  const percentProgress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onTouchStart={handleMouseMove}
      className="relative aspect-video w-full bg-black rounded-xl sm:rounded-3xl overflow-hidden shadow-2xl group select-none border border-[#202020]"
    >
      <video
        ref={videoRef}
        onClick={togglePlay}
        onTimeUpdate={() => {
          if (videoRef.current) {
            setCurrentTime(videoRef.current.currentTime);
          }
        }}
        onDurationChange={() => {
          if (videoRef.current) {
            setDuration(videoRef.current.duration);
          }
        }}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => {
          setIsBuffering(false);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        className="w-full h-full object-contain cursor-pointer"
        playsInline
      />

      {/* Buffering Indicator */}
      {isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-none">
          <Loader2 className="w-10 h-10 sm:w-14 sm:h-14 text-[#E50914] animate-spin" />
        </div>
      )}

      {/* Dynamic Watermark (Anti-Piracy Deterrent - PRD F-044) */}
      {watermarkText && (
        <div className="absolute top-4 sm:top-6 right-4 sm:right-6 pointer-events-none select-none opacity-20">
          <div className="text-[10px] sm:text-xs font-mono text-white bg-black/60 px-2 py-0.5 rounded border border-white/10">
            {watermarkText}
          </div>
        </div>
      )}

      {/* Header bar overlay */}
      <div
        className={`absolute top-0 inset-x-0 p-3 sm:p-5 bg-gradient-to-b from-black/90 to-transparent transition-opacity duration-300 flex items-center justify-between pointer-events-none ${
          showControls ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="text-xs sm:text-sm font-bold text-white drop-shadow truncate max-w-[70%]">
          {title}
        </span>
        <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-bold text-[#E50914] bg-[#E50914]/10 border border-[#E50914]/30 px-2.5 py-0.5 rounded-full backdrop-blur-md">
          <span>HLS ULTRA</span>
        </div>
      </div>

      {/* Netflix Signature Red Controls Bottom Bar */}
      <div
        className={`absolute bottom-0 inset-x-0 p-3 sm:p-5 bg-gradient-to-t from-black via-black/80 to-transparent transition-opacity duration-300 space-y-2 sm:space-y-3 ${
          showControls ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* Progress Bar (Netflix Red) */}
        <div className="relative w-full flex items-center">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1 sm:h-1.5 bg-[#333333] rounded-lg appearance-none cursor-pointer accent-[#E50914] hover:h-2 transition-all"
          />
        </div>

        {/* Buttons Controls Row */}
        <div className="flex items-center justify-between text-white text-xs">
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Play/Pause */}
            <button
              onClick={togglePlay}
              className="p-1 sm:p-1.5 hover:bg-white/10 rounded-full transition-colors text-white"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
              ) : (
                <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current ml-0.5" />
              )}
            </button>

            {/* Volume control */}
            <div className="hidden sm:flex items-center gap-2">
              <button
                onClick={toggleMute}
                className="p-1 hover:bg-white/10 rounded-full transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-[#A3A3A3]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-white" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-16 h-1 bg-[#333333] rounded-lg appearance-none cursor-pointer accent-[#E50914]"
              />
            </div>

            {/* Time */}
            <span className="text-[10px] sm:text-xs text-[#A3A3A3] font-mono">
              {formatDuration(Math.floor(currentTime))} / {formatDuration(Math.floor(duration))}
            </span>
          </div>

          <div className="flex items-center gap-2 relative">
            {/* Speed & Quality Settings */}
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-1 text-white"
            >
              <span className="text-[10px] sm:text-xs font-bold">{playbackRate}x</span>
              <Settings className="w-4 h-4" />
            </button>

            {/* Settings Popup */}
            {showSettings && (
              <div className="absolute bottom-10 right-0 bg-[#141414] border border-[#2A2A2A] rounded-xl p-3 shadow-2xl w-44 text-xs space-y-3 z-30">
                <div>
                  <span className="font-bold text-[#71767B] text-[9px] uppercase tracking-wider block mb-1">
                    Vitesse
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {[0.75, 1, 1.25, 1.5].map((rate) => (
                      <button
                        key={rate}
                        onClick={() => changePlaybackRate(rate)}
                        className={`px-1 py-1 rounded text-center font-bold text-[10px] ${
                          playbackRate === rate
                            ? "bg-[#E50914] text-white"
                            : "bg-[#202020] text-[#A3A3A3] hover:text-white"
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                {qualities.length > 0 && (
                  <div>
                    <span className="font-bold text-[#71767B] text-[9px] uppercase tracking-wider block mb-1">
                      Résolution HLS
                    </span>
                    <div className="space-y-1">
                      <button
                        onClick={() => changeQuality(-1)}
                        className={`w-full text-left px-2 py-1 rounded text-[10px] ${
                          currentQuality === -1
                            ? "bg-[#E50914] text-white font-bold"
                            : "bg-[#202020] text-[#A3A3A3]"
                        }`}
                      >
                        Automatique
                      </button>
                      {qualities.map((q, idx) => (
                        <button
                          key={q}
                          onClick={() => changeQuality(idx)}
                          className={`w-full text-left px-2 py-1 rounded text-[10px] ${
                            currentQuality === idx
                              ? "bg-[#E50914] text-white font-bold"
                              : "bg-[#202020] text-[#A3A3A3]"
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Fullscreen toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-white"
            >
              {isFullscreen ? (
                <Minimize className="w-4 h-4" />
              ) : (
                <Maximize className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
