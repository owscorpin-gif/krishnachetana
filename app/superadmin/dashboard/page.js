"use client";

import { useAuth } from "@/components/AuthContext";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import SectionHeading from "@/components/SectionHeading";
import { adminApi } from "@/lib/adminApi";
import { motion, AnimatePresence } from "framer-motion";

export default function SuperAdminDashboard() {
    const { user, isSuperAdmin, isLoading: authLoading } = useAuth();
    const router = useRouter();
    
    // Lifted State
    const [admins, setAdmins] = useState([]);
    const [students, setStudents] = useState([]);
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

    const refreshAllData = useCallback(async () => {
        setIsLoading(true);
        await Promise.all([loadAdmins(), loadStudents()]);
        setIsLoading(false);
    }, [loadAdmins, loadStudents]);

    useEffect(() => {
        if (!authLoading && !isSuperAdmin) {
            router.push("/dashboard");
        }
    }, [isSuperAdmin, authLoading, router]);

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
        <main className="section-padding" style={{ minHeight: '100vh', paddingTop: '120px', backgroundColor: 'var(--background)' }}>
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

    const allTabs = ["categories", "courses", "lessons", "quizzes", "students", "teachers", "library"];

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
                                        const hasAccess = admin.admin_access?.includes(tab);
                                        return (
                                            <label key={tab} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '6px 14px', borderRadius: '20px', border: '1px solid var(--border)', backgroundColor: hasAccess ? 'rgba(212, 168, 67, 0.1)' : 'transparent', transition: 'all 0.2s ease' }}>
                                                <input type="checkbox" checked={hasAccess || false} onChange={() => togglePermission(admin.id, admin.admin_access || [], tab)} style={{ display: 'none' }} />
                                                <div style={{ width: '12px', height: '12px', borderRadius: '3px', border: '1px solid var(--saffron)', backgroundColor: hasAccess ? 'var(--saffron)' : 'transparent' }}></div>
                                                <span style={{ textTransform: 'capitalize' }}>{tab}</span>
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
