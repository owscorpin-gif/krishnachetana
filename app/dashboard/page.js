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

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login?redirect=/dashboard");
        }
    }, [user, authLoading, router]);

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
        <main className="section-padding spiritual-gradient" style={{ minHeight: '100vh', paddingTop: '120px' }}>
            <div className="container">
                <header style={{ marginBottom: '3rem', borderBottom: '1px solid var(--border)', paddingBottom: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '2rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                            <div style={{ position: 'relative' }}>
                                <img 
                                    src={userPhoto} 
                                    alt="" 
                                    style={{ width: '80px', height: '80px', borderRadius: '50%', border: '3px solid var(--saffron)', objectFit: 'cover', backgroundColor: 'var(--card-bg)' }} 
                                    referrerPolicy="no-referrer"
                                />
                                <div style={{ position: 'absolute', bottom: 0, right: 0, width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#10b981', border: '2px solid white' }}></div>
                            </div>
                            <div>
                                <h1 style={{ fontSize: '2.2rem', color: 'var(--maroon)', marginBottom: '0.2rem' }}>
                                    Namaste, {profile?.full_name?.split(' ')[0] || user.email?.split('@')[0] || "Seeker"}
                                </h1>
                                <p style={{ color: 'var(--sandalwood)', fontSize: '1rem', fontWeight: '500' }}>Your path to enlightenment continues.</p>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <Button 
                                variant={activeTab === 'courses' ? 'primary' : 'ghost'} 
                                onClick={() => setActiveTab('courses')}
                                style={{ borderRadius: '12px' }}
                            >
                                🧘 My Journeys
                            </Button>
                            <Button 
                                variant={activeTab === 'profile' ? 'primary' : 'ghost'} 
                                onClick={() => setActiveTab('profile')}
                                style={{ borderRadius: '12px' }}
                            >
                                🕉️ Profile Settings
                            </Button>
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
                            style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '3rem' }}
                        >
                            {/* ENROLLED JOURNEYS */}
                            <div>
                                <SectionHeading title="Active Sacred Journeys" centered={false} />
                                <div style={{ display: 'grid', gap: '1.5rem', marginTop: '2rem' }}>
                                    {loadingData && enrollments.length === 0 ? (
                                        <p>Seeking enrollments...</p>
                                    ) : enrollments.length > 0 ? (
                                        enrollments.map(item => (
                                            <motion.div
                                                key={item.id}
                                                whileHover={{ scale: 1.01, boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                                                className="glassmorphism"
                                                style={{
                                                    padding: '1.5rem',
                                                    borderRadius: '24px',
                                                    display: 'flex',
                                                    gap: '1.5rem',
                                                    alignItems: 'center',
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
                                                    <h3 style={{ fontSize: '1.3rem', marginBottom: '0.4rem', color: 'var(--maroon)' }}>{item.courses.title}</h3>
                                                    <p style={{ fontSize: '0.9rem', opacity: 0.7, marginBottom: '1rem' }}>Enrolled on {new Date(item.enrolled_at).toLocaleDateString()}</p>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                                        <span style={{ 
                                                            padding: '4px 12px', 
                                                            borderRadius: '20px', 
                                                            fontSize: '0.75rem', 
                                                            fontWeight: '700', 
                                                            backgroundColor: item.status === 'active' ? 'rgba(212, 168, 67, 0.1)' : '#ecfdf5',
                                                            color: item.status === 'active' ? 'var(--saffron)' : '#10b981',
                                                            border: '1px solid currentColor'
                                                        }}>
                                                            {item.status.toUpperCase()}
                                                        </span>
                                                        <Link href={`/courses/${item.courses.slug}`}>
                                                            <span style={{ fontSize: '0.9rem', color: 'var(--maroon)', fontWeight: '600', textDecoration: 'underline' }}>Enter Dhama</span>
                                                        </Link>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))
                                    ) : (
                                        <div style={{ padding: '4rem', textAlign: 'center', border: '2px dashed var(--border)', borderRadius: '24px' }}>
                                            <p style={{ opacity: 0.6, fontSize: '1.1rem', marginBottom: '1.5rem' }}>Your journey has not yet begun on this path.</p>
                                            <Link href="/courses">
                                                <Button variant="primary">Explore Sacred Courses</Button>
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* SPIRITUAL IDENTITY CARD */}
                            <aside>
                                <motion.div 
                                    key={refreshTrigger}
                                    whileHover={{ y: -5 }}
                                    className="glassmorphism identity-card"
                                    style={{ 
                                        padding: '2.5rem', 
                                        borderRadius: '32px', 
                                        border: '2px solid var(--saffron)',
                                        background: 'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(212,168,67,0.05))',
                                        position: 'relative',
                                        overflow: 'hidden'
                                    }}
                                >
                                    <div style={{ position: 'absolute', top: '-20px', right: '-20px', opacity: 0.05, fontSize: '8rem' }}>🕉️</div>
                                    
                                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                                        <img 
                                            src={userPhoto} 
                                            alt="" 
                                            style={{ width: '120px', height: '120px', borderRadius: '50%', border: '4px solid var(--saffron)', marginBottom: '1rem', objectFit: 'cover' }} 
                                            referrerPolicy="no-referrer"
                                        />
                                        <h3 style={{ color: 'var(--maroon)', fontSize: '1.4rem', marginBottom: '0.5rem' }}>
                                            {profile?.initiation_name || profile?.full_name || "Seeker"}
                                        </h3>
                                        {profile?.initiation_name && <p style={{ fontSize: '0.85rem', opacity: 0.6, marginTop: '-0.3rem' }}>({profile.full_name})</p>}
                                        <span style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.1rem', color: 'var(--saffron)', border: '1px solid var(--saffron)', padding: '4px 12px', borderRadius: '20px' }}>
                                            Validated Student
                                        </span>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Spiritual Master</span>
                                            <span style={detailValueStyle}>{profile?.spiritual_master || "Yet to be guided"}</span>
                                        </div>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Temple</span>
                                            <span style={detailValueStyle}>{profile?.temple_association || "Universal Dweller"}</span>
                                        </div>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Profession</span>
                                            <span style={detailValueStyle}>{profile?.profession || "Life Long Learner"}</span>
                                        </div>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Location</span>
                                            <span style={detailValueStyle}>
                                                {profile?.city && `${profile.city}, `}
                                                {profile?.state && `${profile.state}, `}
                                                {profile?.country || "Earth"} 
                                                {profile?.pin_code && ` (${profile.pin_code})`}
                                            </span>
                                        </div>
                                        <div style={detailRowStyle}>
                                            <span style={detailLabelStyle}>Communication</span>
                                            <span style={detailValueStyle}>{profile?.mobile || "No Mobile"} • {user.email}</span>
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
                                                <span style={{ ...detailValueStyle, fontSize: '0.85rem', fontWeight: '400', opacity: 0.8 }}>{profile.address}</span>
                                            </div>
                                        )}
                                        
                                        {(profile?.father_name || profile?.mother_name) && (
                                            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                                                <div style={detailRowStyle}>
                                                    <span style={detailLabelStyle}>Lineage</span>
                                                    <span style={detailValueStyle}>{profile?.father_name}{profile?.father_name && ' & '}{profile?.mother_name}</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Debug Data Visibility (Can be hidden later) */}
                                    <div style={{ marginTop: '1rem', borderTop: '1px dashed var(--border)', paddingTop: '1rem', fontSize: '0.6rem', opacity: 0.3 }}>
                                        Check raw: {Object.keys(profile || {}).filter(k => profile[k] && typeof profile[k] !== 'object').join(', ')}
                                    </div>

                                    <div style={{ marginTop: '2.5rem', textAlign: 'center' }}>
                                        <p style={{ fontSize: '0.8rem', fontStyle: 'italic', opacity: 0.6 }}>&quot;The path of knowledge is the path of peace.&quot;</p>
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
                            <div className="glassmorphism" style={{ padding: '3rem', borderRadius: '32px', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '2rem' }}>
                                    <SectionHeading title="Identity Management" subtitle="Refine your sacred data and portrait" centered={false} />
                                    
                                    {/* Photo Upload Section */}
                                    <div style={{ textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.02)', padding: '1.5rem', borderRadius: '24px', border: '1px dashed var(--border)', minWidth: '250px' }}>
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
                                            style={{ padding: '1.2rem 4rem', fontSize: '1.1rem', borderRadius: '16px', boxShadow: '0 8px 20px rgba(212, 168, 67, 0.3)' }}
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
                .glassmorphism {
                    background: rgba(255, 255, 255, 0.7);
                    backdrop-filter: blur(14px);
                    -webkit-backdrop-filter: blur(14px);
                }
                .identity-card {
                    box-shadow: 0 20px 50px rgba(0,0,0,0.1);
                }
                :global(.dark) .glassmorphism {
                    background: rgba(35, 35, 35, 0.85);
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
    fontWeight: '800',
    color: 'var(--maroon)',
    opacity: 0.7,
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
    transition: 'all 0.3s cubic-bezier(0.165, 0.84, 0.44, 1)',
    '&:focus': {
        borderColor: 'var(--saffron)',
        boxShadow: '0 0 0 4px rgba(212, 168, 67, 0.1)'
    }
};

const groupHeaderStyle = {
    fontSize: '0.9rem',
    textTransform: 'uppercase',
    letterSpacing: '0.2rem',
    color: 'var(--sandalwood)',
    borderBottom: '2px solid var(--border)',
    paddingBottom: '0.75rem',
    marginBottom: '0.5rem',
    fontWeight: '900'
};

const detailRowStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem'
};

const detailLabelStyle = {
    fontSize: '0.7rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05rem',
    opacity: 0.5,
    fontWeight: '700'
};

const detailValueStyle = {
    fontSize: '1rem',
    color: 'var(--foreground)',
    fontWeight: '600'
};
