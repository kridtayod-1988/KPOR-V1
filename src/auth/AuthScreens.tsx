import React, { useState, useEffect } from "react";
import { auth, googleProvider, handleFirestoreError, OperationType } from "../../firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  signInWithPopup,
  updateProfile,
  updatePassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
  User
} from "firebase/auth";
import { ensureUserProfileDoc } from "../examStorageService";
import type { EducationLevel } from "../types";

const EDUCATION_OPTIONS: EducationLevel[] = ["ปวช.", "ปวส.", "ปริญญาตรี", "ปริญญาโท", "ปริญญาเอก", "อื่นๆ"];

const C = {
  bg: "#f0f2f8",
  surface: "#ffffff",
  border: "#e5e7eb",
  text: "#111827",
  text2: "#6b7280",
  text3: "#9ca3af",
  indigo: "#4f46e5",
  indigo2: "#4338ca",
  green: "#16a34a",
  red: "#dc2626"
};

export interface AuthSession {
  user: {
    id: string;
    email: string | null;
    app_metadata?: { providers?: string[] };
    user_metadata?: { display_name?: string; full_name?: string; name?: string };
  };
}

export function ChangePasswordScreen({
  onCancel,
  onDone
}: {
  userEmail?: string | null;
  onCancel: () => void;
  onDone: () => void;
}) {
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 6) {
      setErr("รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (newPw !== confirmPw) {
      setErr("รหัสผ่านไม่ตรงกัน");
      return;
    }
    if (!auth.currentUser) return;
    setLoading(true);
    setErr("");
    try {
      await updatePassword(auth.currentUser, newPw);
      setOk(true);
      setTimeout(onDone, 1200);
    } catch (e: any) {
      setErr(e.message || "เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน (กรุณาเข้าสู่ระบบใหม่อีกครั้ง)");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {err && (
        <div style={{ padding: "8px 12px", background: "#fef2f2", border: `1px solid ${C.red}`, borderRadius: 8, color: C.red, fontSize: ".8rem" }}>
          {err}
        </div>
      )}
      {ok && (
        <div style={{ padding: "8px 12px", background: "#f0fdf4", border: `1px solid ${C.green}`, borderRadius: 8, color: C.green, fontSize: ".8rem" }}>
          ✅ เปลี่ยนรหัสผ่านสำเร็จ!
        </div>
      )}
      <div>
        <label style={{ fontSize: ".76rem", fontWeight: 700, color: C.text2, display: "block", marginBottom: 4 }}>รหัสผ่านใหม่</label>
        <input
          type="password"
          value={newPw}
          onChange={e => setNewPw(e.target.value)}
          required
          style={{ width: "100%", padding: "9px 12px", border: `1.5px solid ${C.border}`, borderRadius: 8, fontSize: ".85rem", outline: "none", boxSizing: "border-box" }}
        />
      </div>
      <div>
        <label style={{ fontSize: ".76rem", fontWeight: 700, color: C.text2, display: "block", marginBottom: 4 }}>ยืนยันรหัสผ่านใหม่</label>
        <input
          type="password"
          value={confirmPw}
          onChange={e => setConfirmPw(e.target.value)}
          required
          style={{ width: "100%", padding: "9px 12px", border: `1.5px solid ${C.border}`, borderRadius: 8, fontSize: ".85rem", outline: "none", boxSizing: "border-box" }}
        />
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button
          type="button"
          onClick={onCancel}
          style={{ flex: 1, padding: "10px 0", background: "#f3f4f6", border: `1px solid ${C.border}`, borderRadius: 8, color: C.text2, fontWeight: 600, fontSize: ".85rem" }}
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          disabled={loading || ok}
          style={{ flex: 1, padding: "10px 0", background: C.indigo, border: "none", borderRadius: 8, color: "#fff", fontWeight: 700, fontSize: ".85rem" }}
        >
          {loading ? "กำลังบันทึก..." : "บันทึก"}
        </button>
      </div>
    </form>
  );
}

export default function AuthFlow({
  renderApp
}: {
  renderApp: (props: { session: AuthSession; signOut: () => void }) => React.ReactNode;
}) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [educationLevel, setEducationLevel] = useState<EducationLevel | "">("ปริญญาตรี");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async user => {
      if (user) {
        const userPath = `users/${user.uid}`;
        try {
          await ensureUserProfileDoc(user.uid);
        } catch (e: any) {
          if (e?.code === "permission-denied" || e?.message?.includes("Missing or insufficient permissions")) {
            try {
              handleFirestoreError(e, OperationType.WRITE, userPath);
            } catch (err) {
              console.error(err);
            }
          } else {
            console.warn("Firestore profile init notice:", e);
          }
        }
      }
      setCurrentUser(user);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setAuthError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      setAuthError(err.message?.includes("invalid-credential") || err.message?.includes("wrong-password")
        ? "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
        : "เกิดข้อผิดพลาดในการเข้าสู่ระบบ");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setAuthError("");
    try {
      const res = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName) {
        await updateProfile(res.user, { displayName: displayName.slice(0, 100) });
      }
      const userPath = `users/${res.user.uid}`;
      try {
        await ensureUserProfileDoc(res.user.uid, {
          preferredName: displayName,
          educationLevel
        });
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.CREATE, userPath);
      }
    } catch (err: any) {
      setAuthError(err.message?.includes("email-already-in-use")
        ? "อีเมลนี้มีบัญชีผู้ใช้อยู่แล้ว"
        : "ไม่สามารถสร้างบัญชีได้ (รหัสผ่านต้องมี 6 ตัวขึ้นไป)");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsSubmitting(true);
    setAuthError("");
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const userPath = `users/${res.user.uid}`;
      try {
        await ensureUserProfileDoc(res.user.uid);
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.WRITE, userPath);
      }
    } catch (err: any) {
      setAuthError("ไม่สามารถเข้าสู่ระบบด้วย Google ได้: " + (err.message || ""));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setAuthError("");
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthSuccess("ส่งลิงก์สำหรับรีเซ็ตรหัสผ่านไปยังอีเมลของคุณเรียบร้อยแล้ว");
    } catch (err: any) {
      setAuthError("ไม่พบอีเมลนี้ในระบบ");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg }}>
        <div style={{ textAlign: "center", color: C.text2, fontFamily: "'Sarabun', sans-serif" }}>
          <div style={{ width: 32, height: 32, border: `3px solid ${C.border}`, borderTopColor: C.indigo, borderRadius: "50%", margin: "0 auto 12px", animation: "spin .7s linear infinite" }} />
          กำลังโหลด...
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      </div>
    );
  }

  if (currentUser) {
    const session: AuthSession = {
      user: {
        id: currentUser.uid,
        email: currentUser.email,
        app_metadata: {
          providers: currentUser.providerData.map(p => p.providerId)
        },
        user_metadata: {
          display_name: currentUser.displayName || undefined,
          full_name: currentUser.displayName || undefined,
          name: currentUser.displayName || undefined
        }
      }
    };
    return <>{renderApp({ session, signOut: () => fbSignOut(auth) })}</>;
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "'Sarabun', sans-serif" }}>
      <div style={{ background: "#fff", borderRadius: 24, boxShadow: "0 10px 30px rgba(0,0,0,.08)", width: "100%", maxWidth: 420, overflow: "hidden", border: `1px solid ${C.border}` }}>
        <div style={{ background: "linear-gradient(135deg,#4f46e5 0%,#7c3aed 100%)", padding: "28px 24px", textAlign: "center", color: "#fff" }}>
          <div style={{ fontSize: "2rem", marginBottom: 6 }}>🎓</div>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 800, margin: "0 0 4px 0" }}>เตรียมสอบ ก.พ.</h2>
          <p style={{ fontSize: ".82rem", margin: 0, opacity: 0.85 }}>ระบบจำลองสนามสอบและคลังข้อสอบ ก.พ. ภาค ก ระดับ 3</p>
        </div>

        <div style={{ padding: "24px 28px" }}>
          {authError && (
            <div style={{ background: "#fef2f2", border: `1.5px solid ${C.red}`, borderRadius: 10, padding: "10px 14px", color: C.red, fontSize: ".82rem", marginBottom: 14 }}>
              {authError}
            </div>
          )}
          {authSuccess && (
            <div style={{ background: "#f0fdf4", border: `1.5px solid ${C.green}`, borderRadius: 10, padding: "10px 14px", color: C.green, fontSize: ".82rem", marginBottom: 14 }}>
              {authSuccess}
            </div>
          )}

          {view === "login" && (
            <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: ".76rem", fontWeight: 700, color: C.text2, display: "block", marginBottom: 5 }}>อีเมล</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="example@mail.com"
                  required
                  style={{ width: "100%", padding: "10px 14px", background: "#f9fafb", border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: ".88rem", outline: "none", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <label style={{ fontSize: ".76rem", fontWeight: 700, color: C.text2 }}>รหัสผ่าน</label>
                  <button type="button" onClick={() => setView("forgot")} style={{ background: "none", border: "none", color: C.indigo, fontSize: ".74rem", cursor: "pointer", fontWeight: 600 }}>
                    ลืมรหัสผ่าน?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  style={{ width: "100%", padding: "10px 14px", background: "#f9fafb", border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: ".88rem", outline: "none", boxSizing: "border-box" }}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{ width: "100%", padding: "12px 0", background: C.indigo, border: "none", borderRadius: 11, color: "#fff", fontWeight: 800, fontSize: ".92rem", cursor: "pointer", marginTop: 6 }}
              >
                {isSubmitting ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
              </button>

              <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0" }}>
                <div style={{ flex: 1, height: 1, background: C.border }} />
                <span style={{ fontSize: ".72rem", color: C.text3 }}>หรือ</span>
                <div style={{ flex: 1, height: 1, background: C.border }} />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isSubmitting}
                style={{ width: "100%", padding: "10px 0", background: "#fff", border: `1.5px solid ${C.border}`, borderRadius: 11, color: C.text, fontWeight: 700, fontSize: ".86rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
              >
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                เข้าสู่ระบบด้วย Google
              </button>

              <div style={{ textAlign: "center", marginTop: 12, fontSize: ".82rem", color: C.text2 }}>
                ยังไม่มีบัญชี?{" "}
                <button type="button" onClick={() => setView("register")} style={{ background: "none", border: "none", color: C.indigo, fontWeight: 700, cursor: "pointer" }}>
                  สมัครสมาชิก
                </button>
              </div>
            </form>
          )}

          {view === "register" && (
            <form onSubmit={handleRegister} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: ".76rem", fontWeight: 700, color: C.text2, display: "block", marginBottom: 5 }}>ชื่อผู้ใช้ / ชื่อที่แสดง</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="เช่น สมชาย ใจดี"
                  required
                  style={{ width: "100%", padding: "10px 14px", background: "#f9fafb", border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: ".88rem", outline: "none", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ fontSize: ".76rem", fontWeight: 700, color: C.text2, display: "block", marginBottom: 5 }}>อีเมล</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="example@mail.com"
                  required
                  style={{ width: "100%", padding: "10px 14px", background: "#f9fafb", border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: ".88rem", outline: "none", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <label style={{ fontSize: ".76rem", fontWeight: 700, color: C.text2, display: "block", marginBottom: 5 }}>วุฒิการศึกษา (ไม่บังคับ)</label>
                <select
                  value={educationLevel}
                  onChange={e => setEducationLevel(e.target.value as EducationLevel | "")}
                  style={{ width: "100%", padding: "10px 14px", background: "#f9fafb", border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: ".88rem", outline: "none", boxSizing: "border-box" }}
                >
                  <option value="">— กรุณาเลือกวุฒิการศึกษา —</option>
                  {EDUCATION_OPTIONS.map(lvl => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: ".76rem", fontWeight: 700, color: C.text2, display: "block", marginBottom: 5 }}>รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)</label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  style={{ width: "100%", padding: "10px 14px", background: "#f9fafb", border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: ".88rem", outline: "none", boxSizing: "border-box" }}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{ width: "100%", padding: "12px 0", background: C.indigo, border: "none", borderRadius: 11, color: "#fff", fontWeight: 800, fontSize: ".92rem", cursor: "pointer", marginTop: 6 }}
              >
                {isSubmitting ? "กำลังสร้างบัญชี..." : "สมัครสมาชิก"}
              </button>

              <div style={{ textAlign: "center", marginTop: 12, fontSize: ".82rem", color: C.text2 }}>
                มีบัญชีอยู่แล้ว?{" "}
                <button type="button" onClick={() => setView("login")} style={{ background: "none", border: "none", color: C.indigo, fontWeight: 700, cursor: "pointer" }}>
                  เข้าสู่ระบบ
                </button>
              </div>
            </form>
          )}

          {view === "forgot" && (
            <form onSubmit={handleForgotPassword} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: ".76rem", fontWeight: 700, color: C.text2, display: "block", marginBottom: 5 }}>ระบุอีเมลที่ใช้ลงทะเบียน</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="example@mail.com"
                  required
                  style={{ width: "100%", padding: "10px 14px", background: "#f9fafb", border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: ".88rem", outline: "none", boxSizing: "border-box" }}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{ width: "100%", padding: "12px 0", background: C.indigo, border: "none", borderRadius: 11, color: "#fff", fontWeight: 800, fontSize: ".92rem", cursor: "pointer" }}
              >
                {isSubmitting ? "กำลังส่งลิงก์..." : "ส่งลิงก์รีเซ็ตรหัสผ่าน"}
              </button>

              <div style={{ textAlign: "center", marginTop: 12 }}>
                <button type="button" onClick={() => setView("login")} style={{ background: "none", border: "none", color: C.text2, fontSize: ".82rem", cursor: "pointer" }}>
                  ← กลับไปหน้าเข้าสู่ระบบ
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
