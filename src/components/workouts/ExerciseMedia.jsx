import React, { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Sparkles,
  Dumbbell,
  Video,
  Zap,
  Image as ImageIcon,
  RotateCcw,
  AlertCircle,
} from "lucide-react";

/**
 * Reusable ExerciseMedia Component
 * Automatically resolves media priority with fault-tolerant fallbacks:
 * 1. MP4 Video (with loop, muted autoplay, controls, auto-fallback on error)
 * 2. Animated GIF (high-res loop demonstration)
 * 3. Start/Peak WebP Illustrations (with interactive position toggle)
 * 4. Movement Form Card (graceful graphic placeholder with coaching cues)
 */
export const ExerciseMedia = ({
  exercise,
  autoPlay = false,
  className = "",
  showControls = true,
  aspectRatio = "aspect-video",
}) => {
  if (!exercise) return null;

  const {
    videoUrl,
    videoUrlFemale,
    gifUrl,
    thumbnailUrl,
    images = [],
    name,
    primaryMuscle,
    equipment,
    formCues = [],
    attribution,
  } = exercise;

  const hasMaleAndFemale = Boolean(videoUrl && videoUrlFemale);
  const defaultGender = videoUrl ? "male" : videoUrlFemale ? "female" : "male";

  // Active states
  const [activeGender, setActiveGender] = useState(defaultGender);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(true);
  const [imageTab, setImageTab] = useState("start"); // 'start' | 'peak'
  const [isLoading, setIsLoading] = useState(true);

  // Separate, independent error states
  const [videoError, setVideoError] = useState(false);
  const [gifError, setGifError] = useState(false);
  const [thumbError, setThumbError] = useState(false);

  // Active media format: 'video' | 'gif' | 'diagram'
  const initialFormat = (videoUrl || videoUrlFemale) ? "video" : gifUrl ? "gif" : images.length > 0 ? "diagram" : "placeholder";
  const [selectedFormat, setSelectedFormat] = useState(initialFormat);

  const videoRef = useRef(null);

  // Determine current active video URL
  const currentVideoUrl =
    activeGender === "female"
      ? videoUrlFemale || videoUrl
      : videoUrl || videoUrlFemale;

  // Has playable video (URL present and not errored out)
  const canPlayVideo = Boolean(currentVideoUrl && !videoError);
  // Has playable GIF
  const canPlayGif = Boolean(gifUrl && !gifError);
  // Has diagrams
  const canShowDiagrams = Boolean(images && images.length > 0);

  // Reset errors when exercise changes
  useEffect(() => {
    setVideoError(false);
    setGifError(false);
    setThumbError(false);
    setIsLoading(true);
    const nextFormat = (exercise.videoUrl || exercise.videoUrlFemale)
      ? "video"
      : exercise.gifUrl
      ? "gif"
      : exercise.images?.length > 0
      ? "diagram"
      : "placeholder";
    setSelectedFormat(nextFormat);
  }, [exercise._id, exercise.name, currentVideoUrl]);

  // Handle Video Play / Pause
  const togglePlay = (e) => {
    e?.stopPropagation();
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  // Handle Mute Toggle
  const toggleMute = (e) => {
    e?.stopPropagation();
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  // Autoplay management for mobile browsers (requires muted + playsInline)
  useEffect(() => {
    if (canPlayVideo && selectedFormat === "video" && videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.playsInline = true;
      if (autoPlay) {
        videoRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
  }, [canPlayVideo, selectedFormat, autoPlay, currentVideoUrl]);

  // Fallback handler when video fails
  const handleVideoError = () => {
    setVideoError(true);
    setIsLoading(false);
    // If GIF is available, seamlessly fall back to it
    if (gifUrl && !gifError) {
      setSelectedFormat("gif");
    } else if (images && images.length > 0) {
      setSelectedFormat("diagram");
    } else {
      setSelectedFormat("placeholder");
    }
  };

  // -------------------------------------------------------------
  // TIER 1: MP4 VIDEO PLAYER
  // -------------------------------------------------------------
  if (selectedFormat === "video" && canPlayVideo) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl bg-slate-950 flex items-center justify-center ${aspectRatio} ${className} group select-none`}
      >
        <video
          ref={videoRef}
          key={currentVideoUrl}
          src={currentVideoUrl}
          poster={!thumbError && thumbnailUrl ? thumbnailUrl : undefined}
          loop
          muted={isMuted}
          playsInline
          webkit-playsinline="true"
          autoPlay={autoPlay}
          preload="metadata"
          onLoadedData={() => setIsLoading(false)}
          onError={handleVideoError}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          className="w-full h-full object-contain cursor-pointer"
          onClick={togglePlay}
        />

        {/* Loading Spinner */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs z-10">
            <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-purple-500 animate-spin" />
          </div>
        )}

        {/* Video Overlay Top Badges & Format Switcher */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-20">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 border border-white/10">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              HD Video
            </span>

            {/* Quick Switch to GIF if available */}
            {canPlayGif && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedFormat("gif");
                }}
                className="px-2 py-0.5 rounded-md bg-black/60 hover:bg-black/80 backdrop-blur-md text-amber-300 text-[10px] font-bold flex items-center gap-1 border border-white/10 transition-colors cursor-pointer"
                title="Switch to Animated GIF Demo"
              >
                <Zap className="w-2.5 h-2.5 fill-current" />
                GIF
              </button>
            )}
          </div>

          {/* Gender Switcher if both male and female are available */}
          {hasMaleAndFemale && (
            <div className="inline-flex rounded-lg bg-black/70 backdrop-blur-md p-0.5 pointer-events-auto border border-white/15">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveGender("male");
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                  activeGender === "male"
                    ? "bg-purple-600 text-white shadow-xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Male
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveGender("female");
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                  activeGender === "female"
                    ? "bg-purple-600 text-white shadow-xs"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Female
              </button>
            </div>
          )}
        </div>

        {/* Play / Pause Center Flash Overlay */}
        {!isPlaying && !isLoading && (
          <div
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/35 cursor-pointer transition-opacity z-10"
          >
            <div className="w-12 h-12 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-lg transform transition-transform hover:scale-110">
              <Play className="w-5 h-5 fill-slate-900 ml-0.5" />
            </div>
          </div>
        )}

        {/* Bottom Controls Bar */}
        {showControls && (
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-black/70 backdrop-blur-md border border-white/10 text-white text-xs z-20">
            <button
              type="button"
              onClick={togglePlay}
              className="p-1 rounded hover:bg-white/10 transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
            </button>

            <span className="text-[10px] text-slate-300 font-medium truncate max-w-[200px]">
              {name}
            </span>

            <button
              type="button"
              onClick={toggleMute}
              className="p-1 rounded hover:bg-white/10 transition-colors cursor-pointer"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-white" />}
            </button>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // TIER 2: ANIMATED GIF DEMONSTRATION
  // -------------------------------------------------------------
  if ((selectedFormat === "gif" || (!canPlayVideo && canPlayGif)) && canPlayGif) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl bg-white border border-slate-200 flex items-center justify-center ${aspectRatio} ${className} group`}
      >
        <img
          src={gifUrl}
          alt={`${name} animated demonstration`}
          loading="lazy"
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setGifError(true);
            setIsLoading(false);
            if (images && images.length > 0) setSelectedFormat("diagram");
            else setSelectedFormat("placeholder");
          }}
          className="w-full h-full object-contain p-1"
        />

        {/* Loading placeholder */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100 animate-pulse z-10">
            <Dumbbell className="w-7 h-7 text-slate-300 animate-bounce" />
          </div>
        )}

        {/* Top Badges & Video Re-toggle */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-20">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <span className="px-2 py-0.5 rounded-md bg-purple-600/95 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-xs">
              <Zap className="w-2.5 h-2.5 fill-current text-amber-300" />
              Animated Loop Demo
            </span>

            {/* If video is also available, allow switching back */}
            {canPlayVideo && (
              <button
                type="button"
                onClick={() => setSelectedFormat("video")}
                className="px-2 py-0.5 rounded-md bg-black/60 hover:bg-black/80 backdrop-blur-md text-white text-[10px] font-bold flex items-center gap-1 border border-white/10 transition-colors cursor-pointer"
              >
                <Video className="w-2.5 h-2.5" />
                HD Video
              </button>
            )}
          </div>

          {canShowDiagrams && (
            <button
              type="button"
              onClick={() => setSelectedFormat("diagram")}
              className="pointer-events-auto px-2 py-0.5 rounded-md bg-slate-800/80 backdrop-blur-md text-slate-200 hover:text-white text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <ImageIcon className="w-2.5 h-2.5" />
              Diagram
            </button>
          )}
        </div>

        {/* Attribution watermark */}
        {attribution && (
          <div className="absolute bottom-1.5 right-2 pointer-events-none text-[9px] text-slate-400 bg-white/85 px-1.5 py-0.5 rounded border border-slate-200/50">
            {attribution}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // TIER 3: START / PEAK POSITION ILLUSTRATIONS
  // -------------------------------------------------------------
  if ((selectedFormat === "diagram" || (!canPlayVideo && !canPlayGif && canShowDiagrams)) && canShowDiagrams) {
    const hasMultiple = images.length > 1;
    const currentImg = hasMultiple ? (imageTab === "start" ? images[0] : images[1]) : images[0];

    return (
      <div
        className={`relative overflow-hidden rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center ${aspectRatio} ${className}`}
      >
        <img
          src={currentImg}
          alt={`${name} illustration (${imageTab})`}
          loading="lazy"
          className="w-full h-full object-contain p-2"
        />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-20">
          <span className="px-2 py-0.5 rounded-md bg-slate-800/90 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
            Movement Diagram
          </span>

          {canPlayGif && (
            <button
              type="button"
              onClick={() => setSelectedFormat("gif")}
              className="pointer-events-auto px-2 py-0.5 rounded-md bg-purple-600 text-white text-[10px] font-bold flex items-center gap-1 shadow-xs cursor-pointer"
            >
              <Zap className="w-2.5 h-2.5 fill-current" />
              Watch GIF
            </button>
          )}
        </div>

        {/* Start / Peak position switcher */}
        {hasMultiple && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 inline-flex rounded-xl bg-black/70 backdrop-blur-md p-1 border border-white/10 z-20">
            <button
              type="button"
              onClick={() => setImageTab("start")}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                imageTab === "start"
                  ? "bg-purple-600 text-white shadow-xs"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Start Position
            </button>
            <button
              type="button"
              onClick={() => setImageTab("peak")}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                imageTab === "peak"
                  ? "bg-purple-600 text-white shadow-xs"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Peak Position
            </button>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // TIER 4: STATIC THUMBNAIL POSTER
  // -------------------------------------------------------------
  if (thumbnailUrl && !thumbError) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center ${aspectRatio} ${className}`}
      >
        <img
          src={thumbnailUrl}
          alt={name}
          loading="lazy"
          onError={() => setThumbError(true)}
          className="w-full h-full object-contain"
        />
        <div className="absolute top-2.5 left-2.5 pointer-events-none">
          <span className="px-2 py-0.5 rounded-md bg-slate-700/80 text-white text-[10px] font-bold uppercase">
            Exercise Poster
          </span>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // TIER 5: FORM COACHING CARD (When no visual assets are loaded)
  // -------------------------------------------------------------
  return (
    <div
      className={`rounded-2xl bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 border border-purple-500/20 text-white flex flex-col items-center justify-center p-6 text-center ${aspectRatio} ${className} relative overflow-hidden`}
    >
      <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-400/30 text-purple-300 flex items-center justify-center mb-2 shadow-inner">
        <Dumbbell className="w-7 h-7 stroke-[2]" />
      </div>
      <span className="text-sm font-black text-white">{name}</span>
      <span className="text-[11px] font-bold text-purple-300/90 mt-0.5 uppercase tracking-wider">
        {primaryMuscle || "Full Body"} {equipment ? `• ${equipment}` : ""}
      </span>
      {formCues.length > 0 && (
        <p className="text-[10px] text-slate-300/80 mt-2 line-clamp-2 max-w-xs italic">
          💡 “{formCues[0]}”
        </p>
      )}
    </div>
  );
};

export default ExerciseMedia;
