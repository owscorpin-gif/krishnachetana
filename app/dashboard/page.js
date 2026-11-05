"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/components/AuthContext";
import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import SectionHeading from "@/components/SectionHeading";
import { Button } from "@/components/Button";
import { userApi } from "@/lib/userApi";

export default function DashboardPage() {
    const { user, profile, setProfile, refreshProfile, isLoading: authLoading } = useAuth();
    const [activeTab, setActiveTab] = useState('courses'); // 'courses' or 'profile'
    const [enrollments, setEnrollments] = useState([]);
    const [loadingData, setLoadingData] = useState(true);
    const [updateStatus, setUpdateStatus] = useState({ loading: false, success: false, error: null });
    const [formKey, setFormKey] = useState(Date.now());
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);
    const [photoPreview, setPhotoPreview] = useState(null);
    const fileInputRef = useRef(null);
    const router = useRouter();

    // Persist active tab across refreshes/re-renders
    useEffect(() => {
        const savedTab = sessionStorage.getItem('kc_dashboard_tab');
        if (savedTab) setActiveTab(savedTab);
    }, []);

    useEffect(() => {
        sessionStorage.setItem('kc_dashboard_tab', activeTab);
    }, [activeTab]);

    const fetchDashboardData = useCallback(async () => {
        if (!user) return;
        if (enrollments.length === 0) setLoadingData(true);
        try {
            const data = await userApi.getEnrolledCourses(user.id);
            setEnrollments(data);
        } catch (err) {
            console.error("Dashboard Load Error:", err);
        } finally {
            setLoadingData(false);
        }
    }, [user, enrollments.length]);

    // Invalidate BFCache on back-forward navigation
    useEffect(() => {
        const handlePageShow = (event) => {
            if (event.persisted) {
                window.location.reload();
            }
        };
        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, []);

    useEffect(() => {
        if (!authLoading && !user) {
            window.location.replace("/login");
        }
    }, [user, authLoading]);

    useEffect(() => {
        if (user) {
            fetchDashboardData();
        }
    }, [user, fetchDashboardData]);

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setUpdateStatus({ loading: true, success: false, error: null });
        
        const updates = {};
        const form = e.currentTarget;
        const formData = new FormData(form);
        
        // Explicitly capture all possible fields to avoid any FormData iterator issues
        const fieldNames = [
            'full_name', 'mobile', 'initiation_name', 'spiritual_master', 
            'temple_association', 'profession', 'father_name', 'mother_name', 
            'qualification', 'city', 'state', 'country', 'pin_code', 'address'
        ];

        fieldNames.forEach(fieldName => {
            const val = formData.get(fieldName);
            // Only add if not null/undefined. Treat empty strings as null for consistency 
            // if we want to clear fields, or as "" if we want literal empty strings.
            // Supabase handles "" fine for TEXT, but let's be safe.
            updates[fieldName] = val === "" ? null : val;
        });

        try {
            // 1. If a photo was selected but not uploaded, upload it first
            if (fileInputRef.current?.files[0]) {
                const photoUrl = await userApi.uploadAvatar(user.id, fileInputRef.current.files[0]);
                updates.avatar_url = photoUrl; 
                setPhotoPreview(null); 
            }

            // 2. Perform Update
            const updatedProfileData = await userApi.updateProfile(user.id, updates);
            
            // 3. UI Synchronization - UPDATE LOCAL STATE IMMEDIATELY
            if (updatedProfileData) {
                setProfile(updatedProfileData);
            }
            
            // Still trigger context refresh in background to be 100% sure
            refreshProfile(); 
            
            // 4. Force UI Card Refresh (via motion key)
            setRefreshTrigger(prev => prev + 1);
            
            setFormKey(Date.now()); 
            setUpdateStatus({ loading: false, success: true, error: null });
            setTimeout(() => setUpdateStatus(s => ({ ...s, success: false })), 5000);
        } catch (err) {
            console.error("Critical Profile Save Error:", err);
            setUpdateStatus({ loading: false, success: false, error: err.message || "Failed to preserve identity" });
        }
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setPhotoPreview(reader.result);
            reader.readAsDataURL(file);
        }
    };

    const handlePhotoUpload = async () => {
        if (!fileInputRef.current?.files[0] || !user) return;
        setUploadingPhoto(true);
        try {
            await userApi.uploadAvatar(user.id, fileInputRef.current.files[0]);
            await refreshProfile();
            setPhotoPreview(null);
            alert("Sacred Photo Preserved Successfully!");
        } catch (err) {
            alert("Photo Upload Failed: " + err.message);
        } finally {
            setUploadingPhoto(false);
        }
    };

    if (authLoading || !user) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)' }}>
                <p style={{ color: 'var(--saffron)', fontSize: '1.2rem' }}>Loading your spiritual journey...</p>
            </div>
        );
    }

    const professions = [
        "Student", "Academic / Teacher", "Engineer / IT", "Doctor / Healthcare", 
        "Business Owner", "Corporate Employee", "Housewife / Homemaker", 
        "Retired", "Self-Employed", "Other"
    ];

    const userPhoto = photoPreview || profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`;

    return (
        <main className="section-padding spiritual-gradient" style={{ minHeight: '100vh', paddingTop: 'calc(var(--nav-height, 150px) + 2rem)', paddingBottom: '5rem' }}>
            <div className="container">
                <header style={{ marginBottom: '2.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '2rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                            <div style={{ position: 'relative', flexShrink: 0 }}>
                                <img 
                                    src={userPhoto} 
                                    alt="" 
                                    style={{ width: '85px', height: '85px', borderRadius: '50%', border: '3px solid var(--saffron)', objectFit: 'cover', backgroundColor: 'var(--card-bg)' }} 
                                    referrerPolicy="no-referrer"
                                />
                                <div style={{ position: 'absolute', bottom: 2, right: 2, width: '18px', height: '18px', borderRadius: '50%', backgroundColor: '#10b981', border: '2px solid white' }}></div>
                            </div>
                            <div>
                                <h1 style={{ fontSize: '2.3rem', color: 'var(--foreground)', marginBottom: '0.2rem', fontWeight: '700' }}>
                                    Namaste, <span style={{ color: 'var(--maroon)' }}>{profile?.initiation_name || profile?.full_name?.split(' ')[0] || user.email?.split('@')[0] || "Seeker"}</span>
                                </h1>
                                <p style={{ color: 'var(--sandalwood)', fontSize: '1rem', fontWeight: '500' }}>Your path to enlightenment continues.</p>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.6rem', backgroundColor: 'var(--card-bg)', padding: '5px', borderRadius: '16px', border: '1px solid var(--border)' }}>
                            <button 
                                type="button"
                                onClick={() => setActiveTab('courses')}
                                style={{ 
                                    padding: '10px 22px', 
                                    borderRadius: '12px', 
                                    fontWeight: '700', 
                                    fontSize: '0.95rem',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                    border: 'none',
                                    backgroundColor: activeTab === 'courses' ? 'var(--saffron)' : 'transparent',
                                    color: activeTab === 'courses' ? '#FFFFFF' : 'var(--foreground)',
                                    boxShadow: activeTab === 'courses' ? '0 4px 14px rgba(249, 164, 101, 0.35)' : 'none'
                                }}
                            >
                                🧘 My Journeys
                            </button>
                            <button 
                                type="button"
                                onClick={() => setActiveTab('profile')}
                                style={{ 
                                    padding: '10px 22px', 
                                    borderRadius: '12px', 
                                    fontWeight: '700', 
                                    fontSize: '0.95rem',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                    border: 'none',
                                    backgroundColor: activeTab === 'profile' ? 'var(--saffron)' : 'transparent',
                                    color: activeTab === 'profile' ? '#FFFFFF' : 'var(--foreground)',
                                    boxShadow: activeTab === 'profile' ? '0 4px 14px rgba(249, 164, 101, 0.35)' : 'none'
                                }}
                            >
                                🕉️ Profile Settings
                            </button>
                        </div>
                    </div>
                </header>

                <AnimatePresence mode="wait">
                    {activeTab === 'courses' ? (
                        <motion.div
                            key="courses"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="dashboard-grid"
                            style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(320px, 1.2fr)', gap: '2.5rem', alignItems: 'start' }}
                        >
                            {/* ENROLLED JOURNEYS */}
                            <div>
                                <SectionHeading title="Active Sacred Journeys" centered={false} style={{ margin: '0 0 1.5rem 0' }} />
                                <div style={{ display: 'grid', gap: '1.5rem' }}>
                                    {loadingData && enrollments.length === 0 ? (
                                        <div style={{ padding: '3rem', textAlign: 'center', backgroundColor: 'var(--card-bg)', borderRadius: '24px', border: '1px solid var(--border)' }}>
                                            <p style={{ color: 'var(--sandalwood)' }}>Seeking enrollments...</p>
                                        </div>
                                    ) : enrollments.length > 0 ? (
                                        enrollments.map(item => (
                                            <motion.div
                                                key={item.id}
                                                whileHover={{ scale: 1.01, boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}
                                                style={{
                                                    padding: '1.5rem',
                                                    borderRadius: '24px',
                                                    display: 'flex',
                                                    gap: '1.5rem',
                                                    alignItems: 'center',
                                                    backgroundColor: 'var(--card-bg)',
                                                    border: '1px solid var(--border)',
                                                    flexWrap: 'wrap'
                                                }}
                                            >
                                                <img 
                                                    src={item.courses.image_url || "https://images.unsplash.com/photo-1545062990-4a95e8e4b787?auto=format&fit=crop&w=400&q=80"} 
                                                    alt="" 
                                                    style={{ width: '100px', height: '100px', borderRadius: '16px', objectFit: 'cover' }} 
                                                    referrerPolicy="no-referrer"
                                                />
                                                <div style={{ flex: 1, minWidth: '200px' }}>
                                                    <h3 style={{ fontSize: '1.3rem', marginBottom: '0.4rem', color: 'var(--foreground)', fontWeight: '700' }}>{item.courses.title}</h3>
                                                    <p style={{ fontSize: '0.9rem', color: 'var(--sandalwood)', marginBottom: '1rem' }}>Enrolled on {new Date(item.enrolled_at).toLocaleDateString()}</p>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                        <span style={{ 
                                                            padding: '4px 12px', 
                                                            borderRadius: '20px', 
                                                            fontSize: '0.75rem', 
                                                            fontWeight: '700', 
                                                            backgroundColor: item.status === 'active' ? 'rgba(212, 168, 67, 0.15)' : '#ecfdf5',
                                                            color: item.status === 'active' ? 'var(--saffron)' : '#10b981',
                                                            border: '1px solid currentColor'
                                                        }}>
                                                            {item.status.toUpperCase()}
                                                        </span>
                                                        <Link href={`/courses/${item.courses.slug}`}>
                                                            <span style={{ fontSize: '0.9rem', color: 'var(--saffron)', fontWeight: '600', textDecoration: 'underline' }}>Enter Dhama</span>
                                                        </Link>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))
                                    ) : (
                                        <div style={{ 
                                            padding: '3.5rem 2rem', 
                                            textAlign: 'center', 
                                            border: '1.5px dashed var(--border)', 
                                            borderRadius: '24px',
                                            backgroundColor: 'var(--card-bg)'
                                        }}>
                                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📿</div>
                                            <h3 style={{ fontSize: '1.35rem', color: 'var(--foreground)', marginBottom: '0.5rem', fontWeight: '700' }}>
                                                No Active Journeys Yet
                                            </h3>
                                            <p style={{ color: 'var(--sandalwood)', fontSize: '0.95rem', maxWidth: '380px', margin: '0 auto 1.8rem auto', lineHeight: 1.6 }}>
                                                Begin your spiritual path by enrolling in sacred courses and guided wisdom journeys.
                                            </p>
                                            <Link href="/courses">
                                                <Button variant="primary" style={{ padding: '12px 28px' }}>
                                                    Explore Sacred Courses
                                                </Button>
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* SPIRITUAL IDENTITY CARD */}
                            <aside>
                                <SectionHeading title="Spiritual Identity" centered={false} style={{ margin: '0 0 1.5rem 0' }} />
                                <motion.div 
                                    key={refreshTrigger}
                                    whileHover={{ y: -4 }}
                                    className="identity-card"
                                    style={{ 
                                        padding: '2.2rem', 
                                        borderRadius: '28px', 
                                        border: '1.5px solid var(--border)',
                                        backgroundColor: 'var(--card-bg)',
                                        boxShadow: '0 16px 40px rgba(0,0,0,0.06)',
                                        position: 'relative',
                                        overflow: 'hidden'
                                    }}
                                >
                                    <div style={{ position: 'absolute', top: '-15px', right: '-15px', opacity: 0.05, fontSize: '7rem', pointerEvents: 'none' }}>🕉️</div>
                                    
                                    <div style={{ textAlign: 'center', marginBottom: '1.8rem' }}>
                                        <div style={{ position: 'relative', display: 'inline-block', marginBottom: '1rem' }}>
                                            <img 
                                                src={userPhoto} 
                                                alt="" 
                                                style={{ width: '110px', height: '110px', borderRadius: '50%', border: '3px solid var(--saffron)', objectFit: 'cover', display: 'block', backgroundColor: 'var(--background)' }} 
                                                referrerPolicy="no-referrer"
                                            />
                                        </div>
                                        <h3 style={{ color: 'var(--foreground)', fontSize: '1.4rem', fontWeight: '700', marginBottom: '0.3rem' }}>
                                            {profile?.initiation_name || profile?.full_name || "Seeker"}
                                        </h3>
                                        {profile?.initiation_name && profile?.full_name && (
                                            <p style={{ fontSize: '0.85rem', color: 'var(--sandalwood)', marginTop: '-0.1rem', marginBottom: '0.6rem' }}>
                                                ({profile.full_name})
                                            </p>
                                        )}
                                        <span style={{ 
                                            fontSize: '0.72rem', 
                                            fontWeight: '800', 
                                            textTransform: 'uppercase', 
                                            letterSpacing: '0.1rem', 
                                            color: 'var(--saffron)', 
                                            backgroundColor: 'rgba(249, 164, 101, 0.12)', 
                                            border: '1px solid var(--saffron)', 
                                            padding: '4px 14px', 
                                            borderRadius: '20px',
                                            display: 'inline-block'
                                        }}>
                                            Validated Student
                                        </span>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Spiritual Master</span>
                                            <span style={detailValueStyle}>{profile?.spiritual_master || "Yet to be guided"}</span>
                                        </div>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Temple Association</span>
                                            <span style={detailValueStyle}>{profile?.temple_association || "Universal Dweller"}</span>
                                        </div>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Current Profession</span>
                                            <span style={detailValueStyle}>{profile?.profession || "Life Long Learner"}</span>
                                        </div>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Location</span>
                                            <span style={detailValueStyle}>
                                                {[profile?.city, profile?.state, profile?.country || "Earth"].filter(Boolean).join(', ')}
                                                {profile?.pin_code && ` (${profile.pin_code})`}
                                            </span>
                                        </div>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Contact</span>
                                            <span style={detailValueStyle}>
                                                {profile?.mobile ? `${profile.mobile} • ` : ''}{user.email}
                                            </span>
                                        </div>
                                        {profile?.qualification && (
                                            <div style={detailRowStyle}>
                                                <span style={detailLabelStyle}>Qualification</span>
                                                <span style={detailValueStyle}>{profile?.qualification}</span>
                                            </div>
                                        )}
                                        {profile?.address && (
                                            <div style={detailRowStyle}>
                                                <span style={detailLabelStyle}>Sacred Residence</span>
                                                <span style={{ ...detailValueStyle, fontSize: '0.85rem', fontWeight: '400', opacity: 0.85 }}>{profile.address}</span>
                                            </div>
                                        )}
                                        {(profile?.father_name || profile?.mother_name) && (
                                            <div style={detailRowStyle}>
                                                <span style={detailLabelStyle}>Lineage</span>
                                                <span style={detailValueStyle}>
                                                    {[profile?.father_name, profile?.mother_name].filter(Boolean).join(' & ')}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div style={{ marginTop: '2rem', textAlign: 'center', borderTop: '1px solid var(--border)', paddingTop: '1.2rem' }}>
                                        <p style={{ fontSize: '0.85rem', fontStyle: 'italic', color: 'var(--sandalwood)' }}>
                                            &quot;The path of knowledge is the path of peace.&quot;
                                        </p>
                                    </div>
                                </motion.div>
                            </aside>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="profile"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            style={{ maxWidth: '1000px', margin: '0 auto' }}
                        >
                            <div style={{ padding: '3rem', borderRadius: '32px', border: '1px solid var(--border)', backgroundColor: 'var(--card-bg)', boxShadow: '0 16px 40px rgba(0,0,0,0.06)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '2rem' }}>
                                    <SectionHeading title="Identity Management" subtitle="Refine your sacred data and portrait" centered={false} />
                                    
                                    {/* Photo Upload Section */}
                                    <div style={{ textAlign: 'center', backgroundColor: 'var(--background)', padding: '1.5rem', borderRadius: '24px', border: '1px dashed var(--border)', minWidth: '240px' }}>
                                        <img 
                                            src={userPhoto} 
                                            alt="" 
                                            style={{ width: '100px', height: '100px', borderRadius: '50%', border: '2px solid var(--saffron)', marginBottom: '1rem', objectFit: 'cover' }} 
                                            referrerPolicy="no-referrer"
                                        />
                                        <input 
                                            type="file" 
                                            ref={fileInputRef} 
                                            onChange={handlePhotoChange} 
                                            accept="image/*" 
                                            style={{ display: 'none' }} 
                                        />
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                                            <Button variant="outline" onClick={() => fileInputRef.current.click()} style={{ fontSize: '0.85rem' }}>
                                                {photoPreview ? "Change Selected" : "Select Sacred Photo"}
                                            </Button>
                                            {photoPreview && (
                                                <Button variant="primary" onClick={handlePhotoUpload} disabled={uploadingPhoto} style={{ fontSize: '0.85rem' }}>
                                                    {uploadingPhoto ? "Preserving..." : "Preserve Photo"}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                
                                <form 
                                    key={formKey} 
                                    onSubmit={handleProfileUpdate} 
                                    style={{ marginTop: '3rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}
                                >
                                    {/* Personal Info */}
                                    <div style={{ gridColumn: '1 / -1' }}>
                                        <h3 style={groupHeaderStyle}>General Information</h3>
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Full Name</label>
                                        <input type="text" name="full_name" defaultValue={profile?.full_name || ""} style={inputStyle} required />
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Mobile Number</label>
                                        <input type="text" name="mobile" defaultValue={profile?.mobile || ""} style={inputStyle} required />
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Initiation Name</label>
                                        <input type="text" name="initiation_name" defaultValue={profile?.initiation_name || ""} style={inputStyle} placeholder="e.g., Krishna Das" />
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Spiritual Master</label>
                                        <input type="text" name="spiritual_master" defaultValue={profile?.spiritual_master || ""} style={inputStyle} placeholder="Name of your Guru" />
                                    </div>

                                    {/* Association */}
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Temple Association</label>
                                        <input type="text" name="temple_association" defaultValue={profile?.temple_association || ""} style={inputStyle} placeholder="ISKCON Centre" />
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Current Profession</label>
                                        <select name="profession" defaultValue={profile?.profession || ""} style={inputStyle}>
                                            <option value="" disabled>Select Profession</option>
                                            {professions.map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                    </div>

                                    {/* Family & Education */}
                                    <div style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
                                        <h3 style={groupHeaderStyle}>Background & Education</h3>
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Father Name</label>
                                        <input type="text" name="father_name" defaultValue={profile?.father_name || ""} style={inputStyle} />
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Mother Name</label>
                                        <input type="text" name="mother_name" defaultValue={profile?.mother_name || ""} style={inputStyle} />
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Highest Qualification</label>
                                        <input type="text" name="qualification" defaultValue={profile?.qualification || ""} style={inputStyle} />
                                    </div>

                                    {/* Address */}
                                    <div style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
                                        <h3 style={groupHeaderStyle}>Living Location</h3>
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>City</label>
                                        <input type="text" name="city" defaultValue={profile?.city || ""} style={inputStyle} />
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>State / Province</label>
                                        <input type="text" name="state" defaultValue={profile?.state || ""} style={inputStyle} />
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Country</label>
                                        <input type="text" name="country" defaultValue={profile?.country || ""} style={inputStyle} />
                                    </div>
                                    <div style={inputGroupStyle}>
                                        <label style={labelStyle}>Pin / Zip Code</label>
                                        <input type="text" name="pin_code" defaultValue={profile?.pin_code || ""} style={inputStyle} />
                                    </div>
                                    <div style={{ gridColumn: '1 / -1' }}>
                                        <label style={labelStyle}>Complete Address</label>
                                        <textarea name="address" defaultValue={profile?.address || ""} style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }} />
                                    </div>

                                    {/* Actions */}
                                    <div style={{ gridColumn: '1 / -1', marginTop: '2rem', display: 'flex', justifyContent: 'flex-end', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                        {updateStatus.success && (
                                            <motion.span 
                                                initial={{ opacity: 0, scale: 0.9 }} 
                                                animate={{ opacity: 1, scale: 1 }} 
                                                style={{ color: '#10b981', fontWeight: '700' }}
                                            >
                                                ✓ Data Preserved Successfully!
                                            </motion.span>
                                        )}
                                        {updateStatus.error && <span style={{ color: '#ef4444', fontWeight: '700' }}>⚠ Error: {updateStatus.error}</span>}
                                        <Button 
                                            type="submit" 
                                            variant="primary" 
                                            disabled={updateStatus.loading}
                                            style={{ padding: '1.2rem 4rem', fontSize: '1.1rem', borderRadius: '16px', boxShadow: '0 8px 20px rgba(249, 164, 101, 0.3)' }}
                                        >
                                            {updateStatus.loading ? "Preserving..." : "Preserve Identity"}
                                        </Button>
                                    </div>
                                </form>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <style jsx>{`
                .identity-card {
                    box-shadow: 0 16px 40px rgba(0,0,0,0.06);
                }
                @media (max-width: 992px) {
                    .dashboard-grid {
                        grid-template-columns: 1fr !important;
                    }
                }
            `}</style>
        </main>
    );
}

const inputGroupStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem'
};

const labelStyle = {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: 'var(--foreground)',
    opacity: 0.85,
    textTransform: 'uppercase',
    letterSpacing: '0.05rem',
    paddingLeft: '4px'
};

const inputStyle = {
    padding: '1.1rem',
    borderRadius: '14px',
    border: '1px solid var(--border)',
    backgroundColor: 'var(--background)',
    color: 'var(--foreground)',
    fontSize: '1rem',
    outline: 'none',
    transition: 'all 0.3s cubic-bezier(0.165, 0.84, 0.44, 1)'
};

const groupHeaderStyle = {
    fontSize: '0.9rem',
    textTransform: 'uppercase',
    letterSpacing: '0.15rem',
    color: 'var(--sandalwood)',
    borderBottom: '2px solid var(--border)',
    paddingBottom: '0.75rem',
    marginBottom: '0.5rem',
    fontWeight: '900'
};

const detailRowStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    backgroundColor: 'rgba(212, 168, 67, 0.05)',
    border: '1px solid var(--border)'
};

const detailLabelStyle = {
    fontSize: '0.7rem',
    textTransform: 'uppercase',
    letterSpacing: '0.08rem',
    color: 'var(--sandalwood)',
    fontWeight: '700'
};

const detailValueStyle = {
    fontSize: '0.95rem',
    color: 'var(--foreground)',
    fontWeight: '600',
    wordBreak: 'break-word'
};
