"use client";

import { useState, useEffect, useRef } from "react";
import SectionHeading from "@/components/SectionHeading";
import { Button } from "@/components/Button";
import { motion, AnimatePresence } from "framer-motion";
import { publicApi } from "@/lib/publicApi";
import { bookRitualAction } from "@/app/ritual_actions";

export default function ServicesPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [rituals, setRituals] = useState([]);
    const [selectedRitual, setSelectedRitual] = useState("");
    const [loading, setLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [iframeLoading, setIframeLoading] = useState(false);
    const playerRef = useRef(null);

    // Load YouTube IFrame API
    useEffect(() => {
        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = "https://www.youtube.com/iframe_api";
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        }
    }, []);

    // Fail-safe: Hide loading spinner after 6 seconds even if onLoad doesn't fire
    useEffect(() => {
        let timer;
        if (iframeLoading) {
            timer = setTimeout(() => {
                setIframeLoading(false);
            }, 6000);
        }
        return () => clearTimeout(timer);
    }, [iframeLoading]);

    useEffect(() => {
        loadRituals();
    }, []);

    const loadRituals = async () => {
        try {
            const data = await publicApi.getRituals();
            setRituals(data);
        } catch (err) {
            console.error("Error loading rituals:", err);
        }
    };

    const handleOpenModal = () => {
        setIsModalOpen(true);
        setIsSuccess(false);
        setIframeLoading(false); // Don't show spinner yet
        setSelectedRitual(""); // Start with placeholder
    };

    // Handle Player Volume and Unmuting
    useEffect(() => {
        if (selectedRitual) {
            setIframeLoading(true);
            
            // Wait for iframe to exist, then attach player
            const checkIframe = setInterval(() => {
                const iframe = document.getElementById('ritual-player');
                if (iframe && window.YT && window.YT.Player) {
                    clearInterval(checkIframe);
                    new window.YT.Player('ritual-player', {
                        events: {
                            'onReady': (event) => {
                                console.log("Player Ready, attempting 50% volume play");
                                event.target.setVolume(50);
                                event.target.playVideo();
                                setIframeLoading(false);
                            },
                            'onStateChange': (event) => {
                                // If blocked by browser, we might stay paused. 
                                // User can then click to play with sound.
                            }
                        }
                    });
                }
            }, 500);
            return () => clearInterval(checkIframe);
        }
    }, [selectedRitual]);

    const handleRitualChange = (e) => {
        setSelectedRitual(e.target.value);
    };

    const handleBooking = async (e) => {
        e.preventDefault();
        setLoading(true);
        const formData = new FormData(e.target);
        
        // Find ritual title for notification
        const rId = formData.get("ritualId");
        const rTitle = rituals.find(r => r.id === rId)?.title || "General Ritual";
        formData.append("ritualTitle", rTitle);

        try {
            const res = await bookRitualAction(formData);
            if (res.success) {
                setIsSuccess(true);
                setTimeout(() => setIsModalOpen(false), 3000);
            } else {
                alert(res.error);
            }
        } catch (err) {
            alert("Booking failed: " + err.message);
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        if (iframeLoading) {
            const timer = setTimeout(() => {
                setIframeLoading(false);
            }, 6000); // 6 second fail-safe
            return () => clearTimeout(timer);
        }
    }, [iframeLoading]);

    // Video URL Transformer for maximum compatibility (YouTube Preferred)
    const getEmbedUrl = (url) => {
        if (!url) return "";
        console.log("Krishnachetana Debug - Transforming Ritual URL:", url);
        try {
            const cleanUrl = url.trim();
            
            // 1. YouTube Handling (Super-Robust Regex)
            const ytMatch = cleanUrl.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|shorts\/|watch\?v=)|youtu\.be\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/);
            const id = ytMatch ? ytMatch[1] : null;
            
            if (id) {
                // enablejsapi=1 is required for volume control
                return `https://www.youtube.com/embed/${id}?autoplay=1&mute=0&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=${window.location.origin}`;
            }

            // 2. Google Drive Handling (Legacy/Fallback)
            const driveMatch = cleanUrl.match(/\/file\/d\/([^\/\?\#\s]+)/) || cleanUrl.match(/id=([^\/\&\s]+)/);
            const driveId = driveMatch ? driveMatch[1] : null;
            if (driveId) {
                return `https://drive.google.com/file/d/${driveId}/preview?autoplay=1&mute=1`;
            }
        } catch (e) { 
            console.error("URL Parse error", e); 
        }
        return url;
    };

    return (
        <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', minHeight: '80vh' }}>
            <div className="container">
                <SectionHeading
                    subtitle="Direct Connection"
                    title="Spiritual Services"
                />

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3rem', marginBottom: '5rem' }}>
                    {rituals.length > 0 ? (
                        rituals.map((ritual, i) => (
                            <div key={ritual.id} style={{
                                backgroundColor: 'var(--card-bg)',
                                borderRadius: '24px',
                                padding: '3rem 2rem',
                                textAlign: 'center',
                                border: '1px solid var(--border)',
                                display: 'flex',
                                flexDirection: 'column',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
                            }}>
                                <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>📜</div>
                                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', marginBottom: '1rem', color: 'var(--foreground)' }}>
                                    {ritual.title}
                                </h3>
                                <p style={{ fontSize: '1rem', opacity: 0.7, lineHeight: '1.6', marginBottom: '2rem', flexGrow: 1 }}>
                                    {ritual.description || "Divine and sacred ceremony performed for your spiritual growth and well-being."}
                                </p>
                                <div style={{ marginBottom: '2rem' }}>
                                    <span style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--maroon)' }}>{ritual.price}</span>
                                </div>
                                <Button variant="primary" style={{ width: '100%' }} onClick={() => {
                                    setSelectedRitual(ritual.id);
                                    handleOpenModal();
                                }}>Book Ritual</Button>
                            </div>
                        ))
                    ) : (
                        <div style={{ textAlign: 'center', gridColumn: '1 / -1', padding: '4rem' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🕉️</div>
                            <h3 style={{ opacity: 0.7 }}>Preparing Sacred Ceremonies...</h3>
                            <p style={{ opacity: 0.5 }}>Check back soon for upcoming Vedic Yagyas and Poojas.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Booking Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            onClick={() => setIsModalOpen(false)}
                            style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            style={{
                                width: '100%', maxWidth: '800px', backgroundColor: 'var(--card-bg)', borderRadius: '32px',
                                overflow: 'hidden', position: 'relative', border: '1px solid var(--border)',
                                boxShadow: '0 20px 50px rgba(0,0,0,0.3)', display: 'grid', gridTemplateColumns: '1fr 1fr'
                            }}
                            className="modal-responsive"
                        >
                            {/* Left: Video */}
                            <div style={{ backgroundColor: '#000', display: 'flex', flexDirection: 'column', position: 'relative', height: '100%', minHeight: '400px', overflow: 'hidden' }}>
                                {selectedRitual ? (
                                    <>
                                        {iframeLoading && (
                                            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 5, backgroundColor: '#000' }}>
                                                <div className="spinner" style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--gold)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                                                <p style={{ position: 'absolute', marginTop: '80px', color: 'white', opacity: 0.6, fontSize: '0.8rem' }}>Loading Sacred Preview...</p>
                                            </div>
                                        )}
                                        <iframe
                                            id="ritual-player"
                                            key={selectedRitual}
                                            src={getEmbedUrl(rituals.find(r => r.id === selectedRitual)?.video_url)}
                                            style={{ width: '100%', height: '100%', border: 'none', position: 'absolute', inset: 0 }}
                                            allow="autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope; accelerometer"
                                            allowFullScreen
                                        />

                                        {/* Progressive Fallback Link (Always available but subtle) */}
                                        <div style={{ position: 'absolute', bottom: '1rem', left: '0', right: '0', textAlign: 'center', zIndex: 10 }}>
                                            <a 
                                                href={getEmbedUrl(rituals.find(r => r.id === selectedRitual)?.video_url).replace('/embed/', '/watch?v=')}
                                                target="_blank" rel="noopener noreferrer"
                                                style={{ color: 'white', fontSize: '0.75rem', opacity: 0.5, textDecoration: 'underline', backgroundColor: 'rgba(0,0,0,0.3)', padding: '4px 12px', borderRadius: '20px' }}
                                            >
                                                Video not playing? Open in YouTube
                                            </a>
                                        </div>
                                    </>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '1rem', padding: '2rem', textAlign: 'center' }}>
                                        <div style={{ fontSize: '3rem', opacity: 0.5 }}>🕉️</div>
                                        <p style={{ color: 'white', opacity: 0.7 }}>The sacred preview will appear <br/> as you select a ritual</p>
                                    </div>
                                )}
                            </div>

                            {/* Right: Form */}
                            <div style={{ padding: '3rem 2.5rem' }}>
                                {isSuccess ? (
                                    <div style={{ textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                                        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🙏</div>
                                        <h3 style={{ color: 'var(--maroon)', marginBottom: '1rem' }}>Request Submitted</h3>
                                        <p style={{ opacity: 0.7 }}>A sacred advisor will contact you shortly to finalize the ritual details.</p>
                                    </div>
                                ) : (
                                    <>
                                        <h3 style={{ fontSize: '1.8rem', color: 'var(--maroon)', marginBottom: '1.5rem' }}>Book Vedic Ritual</h3>
                                        <form onSubmit={handleBooking} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                                            <select 
                                                name="ritualId" 
                                                required 
                                                style={inputStyle}
                                                value={selectedRitual}
                                                onChange={handleRitualChange}
                                            >
                                                <option value="" disabled>Select yagya and Pooja</option>
                                                {rituals.map(r => <option key={r.id} value={r.id}>{r.title} ({r.price})</option>)}
                                            </select>
                                            <input name="userName" placeholder="Your Full Name" required style={inputStyle} />
                                            <input name="mobile" placeholder="Mobile Number" required style={inputStyle} />
                                            <input name="whatsapp" placeholder="Whatsapp Number (Optional)" style={inputStyle} />
                                            
                                            <div style={{ marginTop: '1rem' }}>
                                                <Button type="submit" variant="primary" style={{ width: '100%', height: '52px' }} disabled={loading}>
                                                    {loading ? "Syncing with Heavens..." : "Confirm Booking Request"}
                                                </Button>
                                                <p style={{ fontSize: '0.75rem', opacity: 0.5, textAlign: 'center', marginTop: '1rem' }}>
                                                    By clicking, you request a sacred ceremony. Payment and scheduling will be handled over call/Whatsapp.
                                                </p>
                                            </div>
                                        </form>
                                    </>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <style jsx>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
                @media (max-width: 768px) {
                    .modal-responsive {
                        grid-template-columns: 1fr !important;
                        max-height: 90vh;
                        overflow-y: auto !important;
                    }
                }
            `}</style>
        </main>
    );
}

const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '12px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--background)',
    color: 'var(--foreground)',
    fontSize: '0.95rem'
};
