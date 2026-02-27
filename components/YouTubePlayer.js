"use client";

import { useEffect, useRef, useState } from "react";

/**
 * YouTubePlayer Component
 * 
 * Props:
 * - videoId: YouTube video ID
 * - onProgress: callback(percentage, currentTime)
 * - onComplete: callback() triggered when >= 85% watched
 * - initialTime: time in seconds to start from
 */
export default function YouTubePlayer({ videoId, onProgress, onComplete, initialTime = 0 }) {
    const playerRef = useRef(null);
    const containerRef = useRef(null);
    const [isPlayerReady, setIsPlayerReady] = useState(false);
    const progressIntervalRef = useRef(null);
    const hasCompletedRef = useRef(false);

    useEffect(() => {
        // Load YouTube IFrame API
        if (!window.YT) {
            const tag = document.createElement("script");
            tag.src = "https://www.youtube.com/iframe_api";
            const firstScriptTag = document.getElementsByTagName("script")[0];
            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        }

        const onYouTubeIframeAPIReady = () => {
            playerRef.current = new window.YT.Player(containerRef.current, {
                videoId: videoId,
                playerVars: {
                    autoplay: 0,
                    modestbranding: 1,
                    rel: 0,
                    showinfo: 0,
                    controls: 1,
                    start: Math.floor(initialTime)
                },
                events: {
                    onReady: (event) => {
                        setIsPlayerReady(true);
                        if (initialTime > 0) {
                            event.target.seekTo(initialTime, true);
                        }
                    },
                    onStateChange: handleStateChange
                }
            });
        };

        if (window.YT && window.YT.Player) {
            onYouTubeIframeAPIReady();
        } else {
            window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;
        }

        return () => {
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
            }
            if (playerRef.current && playerRef.current.destroy) {
                playerRef.current.destroy();
            }
        };
    }, [videoId]);

    const handleStateChange = (event) => {
        // YT.PlayerState.PLAYING = 1
        if (event.data === 1) {
            startTracking();
        } else {
            stopTracking();
        }
    };

    const startTracking = () => {
        if (progressIntervalRef.current) return;

        progressIntervalRef.current = setInterval(() => {
            if (playerRef.current && playerRef.current.getCurrentTime) {
                const currentTime = playerRef.current.getCurrentTime();
                const duration = playerRef.current.getDuration();

                if (duration > 0) {
                    const percentage = Math.floor((currentTime / duration) * 100);

                    if (onProgress) {
                        onProgress(percentage, currentTime);
                    }

                    // Auto-mark completion when >= 85%
                    if (percentage >= 85 && !hasCompletedRef.current) {
                        hasCompletedRef.current = true;
                        if (onComplete) {
                            onComplete();
                        }
                    }
                }
            }
        }, 2000); // Track every 2 seconds
    };

    const stopTracking = () => {
        if (progressIntervalRef.current) {
            clearInterval(progressIntervalRef.current);
            progressIntervalRef.current = null;
        }
    };

    return (
        <div className="youtube-player-wrapper" style={{
            position: 'relative',
            width: '100%',
            paddingTop: '56.25%', // 16:9 Aspect Ratio
            backgroundColor: '#000',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
        }}>
            <div ref={containerRef} style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%'
            }} />
        </div>
    );
}
