"use client";

import { useAuth } from "@/components/AuthContext";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import SectionHeading from "@/components/SectionHeading";
import { adminApi } from "@/lib/adminApi";
import { assignBookingAdminAction, updateBookingStatusAction } from "@/app/ritual_actions";
import { motion, AnimatePresence } from "framer-motion";

export default function SuperAdminDashboard() {
    const { user, isSuperAdmin, isLoading: authLoading } = useAuth();
    const router = useRouter();
    
    // Lifted State
    const [admins, setAdmins] = useState([]);
    const [students, setStudents] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const loadAdmins = useCallback(async () => {
        try {
            const data = await adminApi.getAdmins();
            setAdmins(data);
        } catch (err) {
            console.error("Error loading admins:", err.message || err);
            console.error("Full Error Object:", JSON.stringify(err, null, 2));
        }
    }, []);

    const loadStudents = useCallback(async () => {
        try {
            const data = await adminApi.getStudents();
            setStudents(data);
        } catch (err) {
            console.error("Error loading students:", err.message || err);
            console.error("Full Error Object:", JSON.stringify(err, null, 2));
        }
    }, []);

    const loadBookings = useCallback(async () => {
        try {
            const data = await adminApi.getBookings();
            setBookings(data);
        } catch (err) {
            console.error("Error loading bookings:", err.message || err);
        }
    }, []);

    const refreshAllData = useCallback(async () => {
        setIsLoading(true);
        await Promise.all([loadAdmins(), loadStudents(), loadBookings()]);
        setIsLoading(false);
    }, [loadAdmins, loadStudents, loadBookings]);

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
        if (!authLoading) {
            if (!user) {
                window.location.replace("/admin/login");
            } else if (!isSuperAdmin) {
                window.location.replace("/dashboard");
            }
        }
    }, [user, isSuperAdmin, authLoading]);

    useEffect(() => {
        if (isSuperAdmin) {
            refreshAllData();
        }
    }, [isSuperAdmin, refreshAllData]);

    if (authLoading || !isSuperAdmin) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)' }}>
                <p>Authenticating God Mode...</p>
            </div>
        );
    }

    return (
        <main className="section-padding" style={{ minHeight: '100vh', paddingTop: 'calc(var(--nav-height, 150px) + 2rem)', backgroundColor: 'var(--background)' }}>
            <div className="container">
                <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ fontSize: '2.5rem', color: 'var(--maroon)', marginBottom: '0.5rem' }}>Super Admin Master Control</h1>
                        <p style={{ color: 'var(--sandalwood)' }}>Dedicated environment for absolute platform oversight.</p>
                    </div>
                </header>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '5rem' }}>
                    {/* ROW 1: Admin Matrix */}
                    <AccessControlSection 
                        admins={admins} 
                        refresh={refreshAllData} 
                        isLoading={isLoading} 
                    />

                    {/* ROW 2: Student Overlord */}
                    <StudentOverlordSection 
                        students={students} 
                        refresh={refreshAllData} 
                        isLoading={isLoading} 
                    />

                    {/* ROW 3: Booking Queue */}
                    <BookingQueueSection
                        bookings={bookings}
                        admins={admins}
                        refresh={refreshAllData}
                        isLoading={isLoading}
                    />
                </div>
            </div>
        </main>
    );
}

function AccessControlSection({ admins, refresh, isLoading }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isCreating, setIsCreating] = useState(false);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery) return;
        const res = await adminApi.searchProfiles(searchQuery);
        setSearchResults(res.filter(p => p.role !== 'admin' && p.role !== 'super_admin'));
    };

    const handlePromote = async (id) => {
        if (!confirm("Elevate this user to Admin?")) return;
        try {
            await adminApi.promoteToAdmin(id, ['overview']);
            setSearchQuery('');
            setSearchResults([]);
            await refresh();
        } catch (err) {
            alert("Promotion failed: " + err.message);
        }
    };

    const [confirmingPurge, setConfirmingPurge] = useState(null);

    const handleDemote = async (id) => {
        if (!window.confirm("Revoke this Admin's privileges completely? (They will become a standard student)")) return;
        try {
            await adminApi.demoteFromAdmin(id);
            await refresh();
        } catch (err) {
            alert("Demotion failed: " + err.message);
        }
    };

    const handlePurge = async (id) => {
        try {
            await adminApi.purgeUser(id);
            setConfirmingPurge(null);
            await refresh();
            alert("User successfully eradicated.");
        } catch (err) {
            alert("Purge failed: " + err.message);
            setConfirmingPurge(null);
        }
    };

    const togglePermission = async (adminId, currentAccess, permission) => {
        try {
            let newAccess;
            if (permission === 'all') {
                newAccess = currentAccess.includes('all') ? [] : ['all'];
            } else {
                if (currentAccess.includes('all')) {
                    newAccess = [permission];
                } else {
                    newAccess = currentAccess.includes(permission)
                    ? currentAccess.filter(p => p !== permission)
                    : [...currentAccess, permission];
                }
            }
            await adminApi.updateAdminAccess(adminId, newAccess);
            await refresh();
        } catch (err) {
            alert("Permission update failed: " + err.message);
        }
    };

    const allTabs = [
        { id: "categories", label: "Categories" },
        { id: "courses", label: "Courses" },
        { id: "books", label: "Books" },
        { id: "lessons", label: "Lessons" },
        { id: "quizzes", label: "Quizzes" },
        { id: "students", label: "Students" },
        { id: "teachers", label: "Teachers" },
        { id: "library", label: "Library" },
        { id: "rituals", label: "Rituals & Pooja" },
        { id: "testimonials", label: "Voices of Transformation" }
    ];

    return (
        <section className="dashboard-section">
            <SectionHeading title="Administrator Strategy" subtitle="Modify Roles & Operational UI Capabilities" />
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>
                <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    
                    {/* Create New Admin */}
                    <div>
                        <h3 style={{ marginBottom: '1rem', color: 'var(--maroon)' }}>Create New Admin Direct</h3>
                        <form onSubmit={async (e) => {
                            e.preventDefault();
                            setIsCreating(true);
                            try {
                                const payload = { 
                                    email: e.target.email.value, 
                                    password: e.target.password.value, 
                                    fullName: e.target.fullName.value, 
                                    role: 'admin',
                                    accessLevel: e.target.access.value 
                                };
                                const res = await fetch('/api/admin/create-user', { method: 'POST', body: JSON.stringify(payload) });
                                const data = await res.json();
                                if (data.error) throw new Error(data.error);
                                
                                await refresh();
                                e.target.reset();
                                alert("Admin User Successfully Created & Elevated!");
                            } catch (err) {
                                alert("Creation Failed: " + err.message);
                            } finally {
                                setIsCreating(false);
                            }
                        }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem', backgroundColor: 'var(--background)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                            <input type="text" name="fullName" placeholder="Full Name" required style={inputStyle} />
                            <input type="email" name="email" placeholder="Email Address" required style={inputStyle} />
                            <input type="password" name="password" placeholder="Password (min 6 chars)" required minLength={6} style={inputStyle} />
                            <select name="access" style={inputStyle}>
                                <option value="all">God Mode (All Access)</option>
                                <option value="courses">Course Manager</option>
                                <option value="students">Student Support</option>
                                <option value="testimonials">Voices of Transformation Manager</option>
                            </select>
                            <Button type="submit" variant="primary" disabled={isCreating}>
                                {isCreating ? "Generating Admin..." : "Generate Super Credentials"}
                            </Button>
                        </form>
                    </div>

                    <div style={{height: '1px', backgroundColor: 'var(--border)'}}></div>

                    {/* Elevate Existing */}
                    <div>
                        <h3 style={{ marginBottom: '1rem', color: 'var(--sandalwood)' }}>Elevate Existing Student</h3>
                        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
                            <input 
                                type="text" 
                                placeholder="Exact username or email..." 
                                value={searchQuery} 
                                onChange={(e) => setSearchQuery(e.target.value)}
                                style={{ flex: 1, padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'transparent', color: 'var(--foreground)' }}
                            />
                            <Button type="submit">Search</Button>
                        </form>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {searchResults.map(profile => (
                                <div key={profile.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', border: '1px solid rgba(212,168,67,0.3)', borderRadius: '12px' }}>
                                    <div>
                                        <div style={{ fontWeight: 'bold' }}>{profile.full_name || 'Anonymous'}</div>
                                        <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>{profile.email || `ID: ${profile.id.substring(0,8)}...`}</div>
                                    </div>
                                    <Button variant="primary" onClick={() => handlePromote(profile.id)}>Promote</Button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {isLoading ? <p>Loading Operators...</p> : admins.map(admin => (
                        <div key={admin.id} style={{ backgroundColor: 'var(--ivory)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <h3 style={{ color: 'var(--maroon)', marginBottom: '0.2rem' }}>{admin.full_name || 'Admin'}</h3>
                                    <p style={{ fontSize: '0.9rem', opacity: 0.9, fontWeight: 'bold' }}>{admin.email || ""}</p>
                                    
                                    {/* Admin Specific Details */}
                                    {(admin.initiation_name || admin.spiritual_master || admin.temple_association) && (
                                        <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--maroon)', borderLeft: '2px solid var(--saffron)', paddingLeft: '0.5rem' }}>
                                            {admin.initiation_name && <div><strong>Initiation:</strong> {admin.initiation_name}</div>}
                                            {admin.spiritual_master && <div><strong>Guru:</strong> {admin.spiritual_master}</div>}
                                            {admin.temple_association && <div><strong>Temple:</strong> {admin.temple_association}</div>}
                                        </div>
                                    )}

                                    <p style={{ fontSize: '0.7rem', opacity: 0.5, fontFamily: 'monospace', marginTop: '0.4rem' }}>{admin.id}</p>
                                </div>
                                <div style={{ display: 'flex', gap: '0.8rem' }}>
                                    <button onClick={() => handleDemote(admin.id)} style={{ color: 'var(--sandalwood)', border: '1px solid var(--sandalwood)', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', background: 'transparent', fontSize: '0.8rem' }}>
                                        Revoke
                                    </button>
                                    
                                    {confirmingPurge === admin.id ? (
                                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                                            <button onClick={() => handlePurge(admin.id)} style={{ color: 'white', backgroundColor: 'red', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}>
                                                Confirm Purge
                                            </button>
                                            <button onClick={() => setConfirmingPurge(null)} style={{ color: 'var(--foreground)', border: '1px solid var(--border)', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', background: 'transparent', fontSize: '0.8rem' }}>
                                                Cancel
                                            </button>
                                        </div>
                                    ) : (
                                        <button onClick={() => setConfirmingPurge(admin.id)} style={{ color: 'red', border: '1px solid red', padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', background: 'transparent', fontSize: '0.8rem' }}>
                                            Purge Account
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div>
                                <h4 style={{ marginBottom: '1rem', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.8 }}>Active UI Privileges</h4>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '8px 16px', borderRadius: '20px', border: '1px solid var(--saffron)', backgroundColor: admin.admin_access?.includes('all') ? 'var(--saffron)' : 'transparent', color: admin.admin_access?.includes('all') ? 'white' : 'var(--foreground)', transition: 'all 0.2s ease' }}>
                                        <input type="checkbox" checked={admin.admin_access?.includes('all') || false} onChange={() => togglePermission(admin.id, admin.admin_access || [], 'all')} style={{ display: 'none' }} />
                                        God Mode (Unrestricted)
                                    </label>
                                    
                                    {!admin.admin_access?.includes('all') && allTabs.map(tab => {
                                        const tabId = typeof tab === 'string' ? tab : tab.id;
                                        const tabLabel = typeof tab === 'string' ? tab : tab.label;
                                        const hasAccess = admin.admin_access?.includes(tabId);
                                        return (
                                            <label key={tabId} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '6px 14px', borderRadius: '20px', border: '1px solid var(--border)', backgroundColor: hasAccess ? 'rgba(212, 168, 67, 0.1)' : 'transparent', transition: 'all 0.2s ease' }}>
                                                <input type="checkbox" checked={hasAccess || false} onChange={() => togglePermission(admin.id, admin.admin_access || [], tabId)} style={{ display: 'none' }} />
                                                <div style={{ width: '12px', height: '12px', borderRadius: '3px', border: '1px solid var(--saffron)', backgroundColor: hasAccess ? 'var(--saffron)' : 'transparent' }}></div>
                                                <span>{tabLabel}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    ))}
                    {admins.length === 0 && !isLoading && <p style={{ opacity: 0.6 }}>No standard admins found.</p>}
                </div>
            </div>
        </section>
    );
}

function StudentOverlordSection({ students, refresh, isLoading }) {
    const [isCreating, setIsCreating] = useState(false);
    const [confirmingPurge, setConfirmingPurge] = useState(null);

    const handlePurge = async (id) => {
        try {
            await adminApi.purgeUser(id);
            setConfirmingPurge(null);
            await refresh();
        } catch (err) {
            alert("RPC Execution Failed: " + err.message);
            setConfirmingPurge(null);
        }
    };

    const handleCreateStudent = async (e) => {
        e.preventDefault();
        setIsCreating(true);
        try {
            const payload = { 
                email: e.target.email.value, 
                password: e.target.password.value, 
                fullName: e.target.fullName.value,
                role: 'user' 
            };
            const res = await fetch('/api/admin/create-user', { method: 'POST', body: JSON.stringify(payload) });
            const data = await res.json();
            if (data.error) throw new Error(data.error);
            
            await refresh();
            e.target.reset();
            alert("Student Successfully Registered!");
        } catch (err) {
            alert("Registration Failed: " + err.message);
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <section className="dashboard-section">
            <SectionHeading title="Student Roster & Control" subtitle="Register New Souls & Enforce Access Purges" />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2.5fr', gap: '2rem', marginBottom: '3rem' }}>
                {/* Create Student Form */}
                <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    <h3 style={{ marginBottom: '1.5rem', color: 'var(--maroon)' }}>Onboard New Student</h3>
                    <form onSubmit={handleCreateStudent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <input type="text" name="fullName" placeholder="Full Name" required style={inputStyle} />
                        <input type="email" name="email" placeholder="Email Address" required style={inputStyle} />
                        <input type="password" name="password" placeholder="Password (min 6 chars)" required minLength={6} style={inputStyle} />
                        <Button type="submit" variant="primary" disabled={isCreating}>
                            {isCreating ? "Onboarding..." : "Register Student"}
                        </Button>
                    </form>
                </div>

                {/* Students Table */}
                <div style={{ overflowX: 'auto', backgroundColor: 'var(--ivory)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    {isLoading ? <p>Loading Global Roster...</p> : (
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                                    <th style={{ padding: '1rem', color: 'var(--maroon)' }}>User Details</th>
                                    <th style={{ padding: '1rem', color: 'var(--maroon)' }}>Joined Date</th>
                                    <th style={{ padding: '1rem', color: 'var(--maroon)' }}>Enrollments</th>
                                    <th style={{ padding: '1rem', color: 'var(--maroon)', textAlign: 'right' }}>Nuclear Option</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.filter(s => s.role !== 'admin' && s.role !== 'super_admin').map(student => (
                                    <tr key={student.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                        <td style={{ padding: '1rem' }}>
                                            <div style={{ fontWeight: 'bold' }}>{student.full_name || 'Anonymous User'}</div>
                                            <div style={{ fontSize: '0.85rem', opacity: 0.8, fontWeight: 'bold' }}>{student.email || ""}</div>
                                            
                                            {/* Spiritual & Personal Details */}
                                            {(student.initiation_name || student.spiritual_master || student.temple_association) && (
                                                <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--maroon)', borderLeft: '2px solid var(--saffron)', paddingLeft: '0.5rem' }}>
                                                    {student.initiation_name && <div><strong>Initiation:</strong> {student.initiation_name}</div>}
                                                    {student.spiritual_master && <div><strong>Guru:</strong> {student.spiritual_master}</div>}
                                                    {student.temple_association && <div><strong>Temple:</strong> {student.temple_association}</div>}
                                                </div>
                                            )}
                                            
                                            {/* Profession & Location */}
                                            {(student.profession || student.city || student.state) && (
                                                <div style={{ marginTop: '0.3rem', fontSize: '0.75rem', opacity: 0.7 }}>
                                                     {student.profession && <span>💼 {student.profession}</span>}
                                                     {(student.city || student.state) && <span> 📍 {student.city}{student.city && student.state ? ', ' : ''}{student.state}</span>}
                                                </div>
                                            )}

                                            <div style={{ fontSize: '0.7rem', opacity: 0.4, fontFamily: 'monospace', marginTop: '0.4rem' }}>{student.id.substring(0,8)}...</div>
                                        </td>
                                        <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
                                            {new Date(student.created_at).toLocaleDateString()}
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                                {student.enrollments && student.enrollments.length > 0 ? (
                                                    student.enrollments.map(e => (
                                                        <span key={e.id} style={{ fontSize: '0.7rem', fontWeight: 'bold', color: e.status === 'completed' ? '#10b981' : 'var(--saffron)', background: 'rgba(0,0,0,0.05)', padding: '2px 6px', borderRadius: '4px' }}>
                                                            C-{e.course_id.substring(0,4)}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span style={{ fontSize: '0.85rem', opacity: 0.5 }}>None</span>
                                                )}
                                            </div>
                                        </td>
                                        <td style={{ padding: '1rem', textAlign: 'right' }}>
                                            {confirmingPurge === student.id ? (
                                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                    <button onClick={() => handlePurge(student.id)} style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>
                                                        ERASE NOW
                                                    </button>
                                                    <button onClick={() => setConfirmingPurge(null)} style={{ backgroundColor: 'transparent', color: 'var(--foreground)', border: '1px solid var(--border)', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem' }}>
                                                        Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <button 
                                                    onClick={() => setConfirmingPurge(student.id)}
                                                    style={{ backgroundColor: 'transparent', color: '#ef4444', border: '1px solid #ef4444', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s', fontSize: '0.85rem' }}
                                                    onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#ef4444'; e.currentTarget.style.color = 'white'; }}
                                                    onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#ef4444'; }}
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    {students.filter(s => s.role !== 'admin' && s.role !== 'super_admin').length === 0 && !isLoading && <p style={{ opacity: 0.6, textAlign: 'center', padding: '2rem' }}>No students found in the database.</p>}
                </div>
            </div>
        </section>
    );
}

const inputStyle = {
    padding: '0.8rem',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--foreground)',
    outline: 'none',
    width: '100%'
};

function BookingQueueSection({ bookings, admins, refresh, isLoading }) {
    const [updatingId, setUpdatingId] = useState(null);

    const handleUpdateStatus = async (bookingId, status) => {
        setUpdatingId(bookingId);
        try {
            await updateBookingStatusAction(bookingId, status);
            await refresh();
        } catch (err) {
            alert("Status update failed: " + err.message);
        } finally {
            setUpdatingId(null);
        }
    };

    const handleAssignAdmin = async (bookingId, adminId) => {
        try {
            await assignBookingAdminAction(bookingId, adminId);
            await refresh();
        } catch (err) {
            alert("Assignment failed: " + err.message);
        }
    };

    const pendingCount = bookings.filter(b => b.status === 'pending').length;

    const statusColor = {
        pending: { bg: 'rgba(245,158,11,0.12)', text: '#f59e0b' },
        confirmed: { bg: 'rgba(16,185,129,0.12)', text: '#10b981' },
        completed: { bg: 'rgba(99,102,241,0.12)', text: '#6366f1' },
        cancelled: { bg: 'rgba(239,68,68,0.12)', text: '#ef4444' },
    };

    return (
        <section style={{ marginTop: '2rem' }}>
            <SectionHeading
                title="Ritual Booking Queue"
                subtitle={`${pendingCount} pending booking${pendingCount !== 1 ? 's' : ''} awaiting action`}
            />

            {isLoading ? (
                <p style={{ opacity: 0.6, textAlign: 'center', padding: '3rem' }}>Loading Bookings...</p>
            ) : bookings.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem', backgroundColor: 'var(--card-bg)', borderRadius: '20px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🙏</div>
                    <p style={{ opacity: 0.6 }}>No ritual bookings yet. They will appear here once devotees submit requests.</p>
                </div>
            ) : (
                <div style={{ overflowX: 'auto', backgroundColor: 'var(--card-bg)', borderRadius: '20px', border: '1px solid var(--border)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ backgroundColor: 'rgba(0,0,0,0.02)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05rem', opacity: 0.6, borderBottom: '1px solid var(--border)' }}>
                                <th style={{ padding: '1rem 1.2rem' }}>Date</th>
                                <th style={{ padding: '1rem 1.2rem' }}>Ritual</th>
                                <th style={{ padding: '1rem 1.2rem' }}>Devotee Details</th>
                                <th style={{ padding: '1rem 1.2rem' }}>Status</th>
                                <th style={{ padding: '1rem 1.2rem' }}>Assign Admin</th>
                                <th style={{ padding: '1rem 1.2rem' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bookings.map(booking => {
                                const sc = statusColor[booking.status] || statusColor.pending;
                                const contactNumber = (booking.whatsapp || booking.mobile || '').replace(/[^0-9]/g, '');
                                return (
                                    <tr key={booking.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s' }}>
                                        <td style={{ padding: '1rem 1.2rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                                            {new Date(booking.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </td>
                                        <td style={{ padding: '1rem 1.2rem', fontWeight: '700', color: 'var(--maroon)' }}>
                                            {booking.rituals?.title || '—'}
                                        </td>
                                        <td style={{ padding: '1rem 1.2rem' }}>
                                            <div style={{ fontWeight: '600', marginBottom: '2px' }}>{booking.user_name}</div>
                                            <div style={{ fontSize: '0.8rem', opacity: 0.65 }}>📞 {booking.mobile}</div>
                                            {booking.whatsapp && (
                                                <div style={{ fontSize: '0.8rem', color: '#25D366' }}>💬 {booking.whatsapp}</div>
                                            )}
                                        </td>
                                        <td style={{ padding: '1rem 1.2rem' }}>
                                            <span style={{
                                                padding: '4px 10px', borderRadius: '20px',
                                                fontSize: '11px', fontWeight: '800', textTransform: 'uppercase',
                                                backgroundColor: sc.bg, color: sc.text
                                            }}>
                                                {booking.status}
                                            </span>
                                            {booking.assigned_admin?.full_name && (
                                                <div style={{ fontSize: '11px', marginTop: '4px', opacity: 0.7, color: 'var(--maroon)' }}>
                                                    👤 {booking.assigned_admin.full_name}
                                                </div>
                                            )}
                                        </td>
                                        <td style={{ padding: '1rem 1.2rem' }}>
                                            <select
                                                style={{ ...inputStyle, padding: '6px 10px', fontSize: '0.82rem' }}
                                                value={booking.assigned_admin_id || ''}
                                                onChange={e => handleAssignAdmin(booking.id, e.target.value)}
                                            >
                                                <option value="">Assign Advisor...</option>
                                                {admins.map(a => (
                                                    <option key={a.id} value={a.id}>{a.full_name}</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td style={{ padding: '1rem 1.2rem' }}>
                                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                                {/* WhatsApp Contact */}
                                                <a
                                                    href={`https://wa.me/${contactNumber}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title={`Contact on WhatsApp`}
                                                    style={{
                                                        display: 'inline-flex', alignItems: 'center', gap: '4px',
                                                        backgroundColor: '#25D366', color: 'white',
                                                        padding: '5px 12px', borderRadius: '8px',
                                                        fontSize: '0.78rem', fontWeight: '700',
                                                        textDecoration: 'none', whiteSpace: 'nowrap'
                                                    }}
                                                >
                                                    <svg width="13" height="13" viewBox="0 0 32 32" fill="white"><path d="M16 0C7.163 0 0 7.163 0 16c0 2.82.737 5.47 2.027 7.773L0 32l8.437-2.012A15.934 15.934 0 0 0 16 32c8.837 0 16-7.163 16-16S24.837 0 16 0Zm0 29.333a13.28 13.28 0 0 1-6.773-1.853l-.485-.29-5.008 1.194 1.265-4.876-.316-.5A13.267 13.267 0 0 1 2.667 16C2.667 8.637 8.637 2.667 16 2.667S29.333 8.637 29.333 16 23.363 29.333 16 29.333Zm7.273-9.864c-.4-.2-2.364-1.166-2.73-1.3-.366-.133-.633-.2-.9.2-.266.4-1.033 1.3-1.266 1.566-.234.267-.467.3-.867.1-.4-.2-1.688-.622-3.215-1.983-1.188-1.06-1.99-2.37-2.223-2.77-.232-.4-.025-.617.175-.816.18-.18.4-.466.6-.7.2-.233.266-.4.4-.666.133-.267.066-.5-.033-.7-.1-.2-.9-2.168-1.233-2.967-.324-.78-.654-.674-.9-.686l-.766-.013c-.267 0-.7.1-1.067.5-.367.4-1.4 1.367-1.4 3.334s1.433 3.867 1.633 4.133c.2.267 2.82 4.305 6.833 6.034 4.013 1.73 4.013 1.153 4.747 1.083.733-.067 2.364-.967 2.697-1.9.333-.933.333-1.733.233-1.9-.1-.167-.366-.267-.766-.467Z"/></svg>
                                                    WhatsApp
                                                </a>
                                                {booking.status === 'pending' && (
                                                    <button
                                                        onClick={() => handleUpdateStatus(booking.id, 'confirmed')}
                                                        disabled={updatingId === booking.id}
                                                        style={{ backgroundColor: '#10b981', color: 'white', border: 'none', padding: '5px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.78rem' }}
                                                    >
                                                        {updatingId === booking.id ? '...' : 'Confirm'}
                                                    </button>
                                                )}
                                                {booking.status === 'confirmed' && (
                                                    <button
                                                        onClick={() => handleUpdateStatus(booking.id, 'completed')}
                                                        disabled={updatingId === booking.id}
                                                        style={{ backgroundColor: 'var(--maroon)', color: 'white', border: 'none', padding: '5px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '0.78rem' }}
                                                    >
                                                        {updatingId === booking.id ? '...' : 'Complete'}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
