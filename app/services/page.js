"use client";

// ✅ ADMIN WhatsApp Number — Update this to your business WhatsApp number (with country code, no + or spaces)
const ADMIN_WHATSAPP_NUMBER = "919876543210";

import { useState, useEffect, useRef, useCallback } from "react";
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
    const [bookingDetails, setBookingDetails] = useState(null); // Stores submitted data for WhatsApp message

    // Responsive: detect mobile width
    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const check = () => setIsMobile(window.innerWidth <= 640);
        check();
        window.addEventListener('resize', check);
        return () => window.removeEventListener('resize', check);
    }, []);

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

        const userName = formData.get("userName");
        const mobile = formData.get("mobile");
        const whatsapp = formData.get("whatsapp");

        try {
            const res = await bookRitualAction(formData);
            if (res.success) {
                // Store booking details for WhatsApp message
                setBookingDetails({ ritualTitle: rTitle, userName, mobile, whatsapp });
                setIsSuccess(true);
            } else {
                alert(res.error);
            }
        } catch (err) {
            alert("Booking failed: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    const buildWhatsAppUrl = (details) => {
        const msg = [
            `🙏 New Ritual Booking Request`,
            ``,
            `📿 Ritual: ${details.ritualTitle}`,
            `👤 Name: ${details.userName}`,
            `📞 Mobile: ${details.mobile}`,
            details.whatsapp ? `💬 WhatsApp: ${details.whatsapp}` : null,
        ].filter(Boolean).join('\n');
        return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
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
                                width: '100%',
                                maxWidth: isMobile ? '100%' : '900px',
                                backgroundColor: 'var(--card-bg)',
                                borderRadius: isMobile ? '20px' : '32px',
                                overflow: 'hidden',
                                position: 'relative',
                                border: '1px solid var(--border)',
                                boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
                                display: isMobile ? 'flex' : 'grid',
                                flexDirection: isMobile ? 'column' : 'row',
                                gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                                maxHeight: isMobile ? '92vh' : '85vh',
                                overflowY: 'auto',
                                WebkitOverflowScrolling: 'touch'
                            }}
                        >
                            {/* Top (mobile) / Left (desktop): Video */}
                            <div style={{
                                backgroundColor: '#000',
                                display: 'flex',
                                flexDirection: 'column',
                                position: 'relative',
                                overflow: 'hidden',
                                // On mobile: 16:9 aspect ratio box. On desktop: fill full height.
                                ...(isMobile
                                    ? { width: '100%', aspectRatio: '16 / 9', height: 'auto', flexShrink: 0, borderBottom: '1px solid var(--border)' }
                                    : { minHeight: '420px' }
                                )
                            }}>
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
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                border: 'none',
                                                position: 'absolute',
                                                top: 0, left: 0, right: 0, bottom: 0
                                            }}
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

                            {/* Bottom (mobile) / Right (desktop): Form */}
                            <div style={{ 
                                padding: isMobile ? '2rem 1.5rem 3rem 1.5rem' : '3rem 2.5rem',
                                flexGrow: 1
                            }}>
                                {isSuccess && bookingDetails ? (
                                    <div style={{ textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '1.2rem' }}>
                                        <div style={{ fontSize: '3.5rem' }}>🙏</div>
                                        <h3 style={{ color: 'var(--maroon)' }}>Booking Saved!</h3>

                                        {/* Booking Summary Card */}
                                        <div style={{
                                            backgroundColor: 'var(--background)',
                                            border: '1px solid var(--border)',
                                            borderRadius: '14px',
                                            padding: '1.2rem',
                                            textAlign: 'left',
                                            fontSize: '0.88rem',
                                            lineHeight: '1.9'
                                        }}>
                                            <div><strong style={{ color: 'var(--saffron)' }}>📿 Ritual:</strong> {bookingDetails.ritualTitle}</div>
                                            <div><strong style={{ color: 'var(--saffron)' }}>👤 Name:</strong> {bookingDetails.userName}</div>
                                            <div><strong style={{ color: 'var(--saffron)' }}>📞 Mobile:</strong> {bookingDetails.mobile}</div>
                                            {bookingDetails.whatsapp && <div><strong style={{ color: '#25D366' }}>💬 WhatsApp:</strong> {bookingDetails.whatsapp}</div>}
                                        </div>

                                        <p style={{ opacity: 0.6, fontSize: '0.82rem' }}>Your request is saved. Click below to notify us on WhatsApp instantly.</p>

                                        {/* WhatsApp CTA */}
                                        <a
                                            href={buildWhatsAppUrl(bookingDetails)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '0.7rem',
                                                backgroundColor: '#25D366',
                                                color: 'white',
                                                borderRadius: '14px',
                                                padding: '14px 20px',
                                                fontWeight: '700',
                                                fontSize: '1rem',
                                                textDecoration: 'none',
                                                transition: 'opacity 0.2s',
                                                boxShadow: '0 4px 14px rgba(37,211,102,0.35)'
                                            }}
                                            onMouseOver={e => e.currentTarget.style.opacity = '0.88'}
                                            onMouseOut={e => e.currentTarget.style.opacity = '1'}
                                        >
                                            <svg width="22" height="22" viewBox="0 0 32 32" fill="white"><path d="M16 0C7.163 0 0 7.163 0 16c0 2.82.737 5.47 2.027 7.773L0 32l8.437-2.012A15.934 15.934 0 0 0 16 32c8.837 0 16-7.163 16-16S24.837 0 16 0Zm0 29.333a13.28 13.28 0 0 1-6.773-1.853l-.485-.29-5.008 1.194 1.265-4.876-.316-.5A13.267 13.267 0 0 1 2.667 16C2.667 8.637 8.637 2.667 16 2.667S29.333 8.637 29.333 16 23.363 29.333 16 29.333Zm7.273-9.864c-.4-.2-2.364-1.166-2.73-1.3-.366-.133-.633-.2-.9.2-.266.4-1.033 1.3-1.266 1.566-.234.267-.467.3-.867.1-.4-.2-1.688-.622-3.215-1.983-1.188-1.06-1.99-2.37-2.223-2.77-.232-.4-.025-.617.175-.816.18-.18.4-.466.6-.7.2-.233.266-.4.4-.666.133-.267.066-.5-.033-.7-.1-.2-.9-2.168-1.233-2.967-.324-.78-.654-.674-.9-.686l-.766-.013c-.267 0-.7.1-1.067.5-.367.4-1.4 1.367-1.4 3.334s1.433 3.867 1.633 4.133c.2.267 2.82 4.305 6.833 6.034 4.013 1.73 4.013 1.153 4.747 1.083.733-.067 2.364-.967 2.697-1.9.333-.933.333-1.733.233-1.9-.1-.167-.366-.267-.766-.467Z"/></svg>
                                            Send Booking on WhatsApp
                                        </a>

                                        <button
                                            onClick={() => { setIsModalOpen(false); setBookingDetails(null); }}
                                            style={{ background: 'none', border: '1px solid var(--border)', borderRadius: '10px', padding: '10px', cursor: 'pointer', color: 'var(--foreground)', opacity: 0.6, fontSize: '0.9rem' }}
                                        >
                                            Close
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <h3 style={{ fontSize: '1.8rem', color: 'var(--maroon)', marginBottom: '1.5rem' }}>Book Vedic Ritual</h3>
                                        <form onSubmit={handleBooking} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                                            <select 
                                                name="ritualId" 
                                                required 
                                                style={selectStyle}
                                                value={selectedRitual}
                                                onChange={handleRitualChange}
                                            >
                                                <option value="" disabled>Select yagya and Pooja</option>
                                                {rituals.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}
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
            `}</style>
        </main>
    );
}

const inputStyle = {
    width: '100%',
    padding: '16px 20px',
    borderRadius: '12px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--background)',
    color: 'var(--foreground)',
    fontSize: '1rem',
    boxSizing: 'border-box',
    outline: 'none',
    display: 'block',
    lineHeight: '1.2'
};

const selectStyle = {
    ...inputStyle,
    appearance: 'none',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='rgba(0,0,0,0.5)'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 20px center',
    backgroundSize: '18px',
    paddingRight: '50px',
    paddingLeft: '20px' // Explicitly set to match input
};
