import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import AuthFlow, { ChangePasswordScreen, AuthSession } from "./src/auth/AuthScreens";
import { FONTS, SUBCATS, EXAM_SETS, C, sh, shLg, ALPHA, MODE_LABEL } from "./src/constants";
import { QuestionItem, ExamSetSpec, UserAnswerRecord, SavedSimulationSession } from "./src/types";
import { loadQuestionsForExam, restoreQuestionsByIds, getCategoryGroupSummary, SUBCAT_TO_GPA } from "./src/questionBankService";
import {
  PAST_EXAM_2565_ID,
  PAST_EXAM_2565_SET,
  PAST_EXAM_2565_GROUPS,
  PAST_EXAM_2565_TITLE
} from "./src/pastExam2565";
import {
  saveExamAttempt,
  saveSimulationSession,
  getSavedSimulationSession,
  clearSavedSimulationSession,
  SAVED_SIM_SESSION_ID,
  SAVED_ARCHIVE_SESSION_ID,
  SAVED_CATEGORY_SESSION_ID,
  getUserProfile,
  getUserAttempts,
  computeWeaknessStats,
  syncCatalogToFirestore,
  updateUserEducationLevel,
  EDUCATION_LEVELS,
  UserProfileData,
  AttemptRow
} from "./src/examStorageService";
import type { EducationLevel } from "./src/types";
import * as XLSX from "xlsx";

// ── Timer helpers ─────────────────────────────────────────────────────
function pad(n: number): string { return String(n).padStart(2, "0"); }
function formatTime(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
const DEFAULT_EXAM_MIN = 60;

// ── Tiny atoms ────────────────────────────────────────────────────────
const Label = ({ t }: { t: string }) => (
  <div style={{ fontSize: ".71rem", fontWeight: 700, color: C.text2, textTransform: "uppercase", letterSpacing: ".55px", marginBottom: 5 }}>
    {t}
  </div>
);

const Badge = ({ t, color }: { t: string; color?: string }) => (
  <span style={{
    background: color || "#f3f4f6",
    color: color ? "#fff" : "#374151",
    borderRadius: 20,
    padding: "3px 9px",
    fontSize: ".68rem",
    fontWeight: 700,
    border: `1px solid ${color || "#e5e7eb"}`
  }}>
    {t}
  </span>
);

function Pill({ label, active, color, onClick }: { label: string; active: boolean; color?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "4px 12px",
        borderRadius: 20,
        fontSize: ".74rem",
        cursor: "pointer",
        fontFamily: "'Sarabun',sans-serif",
        fontWeight: active ? 700 : 500,
        background: active ? (color || C.indigo) : "#f3f4f6",
        color: active ? "#fff" : C.text2,
        border: `1.5px solid ${active ? (color || C.indigo) : "#e5e7eb"}`,
        transition: "all .12s"
      }}
    >
      {label}
    </button>
  );
}

function Sel({
  value,
  onChange,
  placeholder,
  children,
  accent
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  children: React.ReactNode;
  accent?: string;
}) {
  return (
    <div style={{ position: "relative" }}>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          width: "100%",
          padding: "9px 32px 9px 12px",
          background: "#f9fafb",
          border: `1.5px solid ${accent || C.border}`,
          borderRadius: 9,
          color: value ? C.text : C.text3,
          fontFamily: "'Sarabun',sans-serif",
          fontSize: ".85rem",
          outline: "none",
          appearance: "none",
          cursor: "pointer",
          transition: "border-color .15s"
        }}
        onFocus={e => (e.target.style.borderColor = accent || C.indigo)}
        onBlur={e => (e.target.style.borderColor = accent || C.border)}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {children}
      </select>
      <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", fontSize: ".62rem", color: C.text3, pointerEvents: "none" }}>
        ▼
      </span>
    </div>
  );
}

function StartBtn({ label, color, onClick, disabled }: { label: string; color: string; onClick: () => void; disabled?: boolean }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        width: "100%",
        padding: "12px 0",
        background: disabled ? "#e5e7eb" : color,
        border: "none",
        borderRadius: 11,
        color: "#fff",
        fontFamily: "'Sarabun',sans-serif",
        fontSize: ".9rem",
        fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer",
        marginTop: "auto",
        filter: hov && !disabled ? "brightness(1.09)" : "none",
        transition: "all .15s",
        boxShadow: hov && !disabled ? `0 4px 16px ${color}55` : "none"
      }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
    >
      {label}
    </button>
  );
}

function ModeCard({ accent, topContent, children }: { accent: string; topContent: React.ReactNode; children: React.ReactNode }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 18,
        border: "1px solid #e8eaf0",
        boxShadow: hov ? shLg : sh,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        transform: hov ? "translateY(-3px)" : "none",
        transition: "all .22s"
      }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
    >
      <div style={{ borderTop: `3.5px solid ${accent}`, padding: "18px 20px 14px", borderBottom: "1px solid #e8eaf0" }}>
        {topContent}
      </div>
      <div style={{ padding: "16px 20px 20px", flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
        {children}
      </div>
    </div>
  );
}

// ── Progress bar with animation ───────────────────────────────────────
function AnimBar({ pct, color, height = 8, delay = 0 }: { pct: number; color: string; height?: number; delay?: number }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(pct), 120 + delay);
    return () => clearTimeout(t);
  }, [pct, delay]);
  return (
    <div style={{ height, background: "#f3f4f6", borderRadius: 99, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${w}%`, background: color, borderRadius: 99, transition: "width .9s cubic-bezier(.4,0,.2,1)" }} />
    </div>
  );
}

// ── Helper: Evaluate Official 3-Part Pass/Fail (60% / 50% / 60% all required) ──
function evaluateSections(
  setInfo: ExamSetSpec | null,
  questions: QuestionItem[],
  answers: Record<string, UserAnswerRecord>
) {
  if (!setInfo?.isGPA3 || !setInfo.sections || questions.length === 0) return null;
  const sections = setInfo.sections.map(sec => {
    const secQs = questions.filter(q => {
      const gpa = SUBCAT_TO_GPA[q.subCat] || q.subCat;
      return sec.ids.includes(q.subCat) || sec.ids.includes(gpa);
    });
    const corr = secQs.reduce((n, q) => n + (answers[q.id]?.sel === q.correct ? 1 : 0), 0);
    const totalQs = secQs.length || sec.q;
    const score = corr * 2;
    const maxScore = totalQs * 2;
    const pct = totalQs > 0 ? Math.round((corr / totalQs) * 100) : 0;
    const reqPct = Math.round((sec.passScore / sec.maxScore) * 100);
    const pass = pct >= reqPct;
    const near = !pass && (reqPct - pct) <= 6;
    return { ...sec, totalQs, score, maxScore, pct, reqPct, pass, near, corr };
  });
  const allPassed = sections.every(s => s.pass);
  const totalScore = sections.reduce((s, x) => s + x.score, 0);
  const totalMax = sections.reduce((s, x) => s + x.maxScore, 0);
  return { sections, allPassed, totalScore, totalMax };
}

// ── GPA3 Section Result ───────────────────────────────────────────────
function GPA3SectionResult({
  answers,
  setInfo,
  questions
}: {
  answers: Record<string, UserAnswerRecord>;
  setInfo: ExamSetSpec | null;
  questions: QuestionItem[];
}) {
  const evaluated = evaluateSections(setInfo, questions, answers);
  if (!evaluated) return null;
  const { sections, allPassed, totalScore, totalMax } = evaluated;

  return (
    <div className="slide-up" style={{ background: "#fff", border: "1px solid #e8eaf0", borderRadius: 20, padding: 22, marginTop: 16, boxShadow: sh }}>
      <div style={{ fontWeight: 800, fontSize: ".95rem", color: C.text, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
        🏆 ผลแยกตามหลักเกณฑ์ 3 ส่วน (ต้องผ่านทุกส่วน)
        <span style={{ marginLeft: "auto", fontSize: ".76rem", fontWeight: 600, color: C.text3 }}>คะแนนรวม {totalScore}/{totalMax}</span>
      </div>

      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
        borderRadius: 14, padding: "13px 20px", marginBottom: 16,
        background: allPassed ? "linear-gradient(135deg,#d1fae5,#a7f3d0)" : "linear-gradient(135deg,#fee2e2,#fecaca)",
        border: `2px solid ${allPassed ? "#6ee7b7" : "#f87171"}`,
        color: allPassed ? "#065f46" : "#991b1b",
        fontWeight: 800, fontSize: ".95rem", flexWrap: "wrap", textAlign: "center"
      }}>
        {allPassed ? "🏆 ผ่านเกณฑ์สอบ ก.พ. ภาค ก ครบทั้ง 3 ส่วน" : "❌ ไม่ผ่านเกณฑ์สอบ ก.พ. ภาค ก"}
        {!allPassed && <span style={{ fontSize: ".74rem", fontWeight: 500 }}>(ส่วนที่ 1 ≥60% · ส่วนที่ 2 ≥50% · ส่วนที่ 3 ≥60% ต้องผ่านทุกส่วน)</span>}
      </div>

      {sections.map((sec, si) => {
        const state = sec.pass ? "pass" : sec.near ? "warn" : "fail";
        const barCol = state === "pass" ? "#16a34a" : state === "warn" ? "#d97706" : "#dc2626";
        const bgCol = state === "pass" ? "#f0fdf4" : state === "warn" ? "#fffbeb" : "#fef2f2";
        const bdCol = state === "pass" ? "#86efac" : state === "warn" ? "#fde68a" : "#fca5a5";
        const txCol = state === "pass" ? "#065f46" : state === "warn" ? "#92400e" : "#991b1b";
        const icon = state === "pass" ? "✅ ผ่าน" : state === "warn" ? "⚠️ ใกล้ผ่าน" : "❌ ไม่ผ่าน";

        return (
          <div key={sec.label} className="fade-in" style={{
            background: bgCol, border: `1.5px solid ${bdCol}`, borderRadius: 14,
            padding: "14px 16px", marginBottom: si < sections.length - 1 ? 12 : 0
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <span style={{ fontSize: "1.1rem" }}>{sec.icon}</span>
                <span style={{ fontWeight: 800, fontSize: ".84rem", color: C.text }}>{sec.label}</span>
              </div>
              <span style={{ fontWeight: 700, fontSize: ".82rem", color: txCol }}>
                {icon} · {sec.corr}/{sec.totalQs} ข้อ ({sec.pct}% · เกณฑ์ ≥{sec.reqPct}%)
              </span>
            </div>

            <div style={{ position: "relative", marginBottom: 6 }}>
              <AnimBar pct={sec.pct} color={barCol} height={10} delay={si * 120} />
              <div style={{
                position: "absolute", top: 0, left: `${sec.reqPct}%`,
                width: 2, height: 10, background: "#374151", opacity: 0.4, borderRadius: 2
              }} />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".72rem", color: C.text3, marginBottom: sec.pass ? 0 : 6 }}>
              <span>{sec.desc}</span>
              <span style={{ fontWeight: 700, color: txCol }}>{sec.score}/{sec.maxScore} คะแนน</span>
            </div>

            {!sec.pass && (
              <div style={{ display: "flex", alignItems: "flex-start", gap: 6, marginTop: 6, padding: "7px 10px", background: "rgba(255,255,255,.6)", borderRadius: 8, fontSize: ".74rem", color: txCol }}>
                <span>💡</span>
                <span>{sec.failMsg}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Result Screen ─────────────────────────────────────────────────────
function ResultScreen({
  answers,
  setInfo,
  onRetry,
  onHome,
  elapsedSec = 0,
  timedOut = false,
  questions = []
}: {
  answers: Record<string, UserAnswerRecord>;
  setInfo: ExamSetSpec | null;
  onRetry: () => void;
  onHome: () => void;
  elapsedSec?: number;
  timedOut?: boolean;
  questions?: QuestionItem[];
}) {
  const total = questions.length;
  const correct = questions.reduce((n, q) => n + (answers[q.id]?.sel === q.correct ? 1 : 0), 0);
  const wrong = questions.reduce((n, q) => {
    const a = answers[q.id];
    return n + (a?.sel != null && a.sel !== q.correct ? 1 : 0);
  }, 0);
  const skipped = total - correct - wrong;
  const scorePerQ = setInfo?.score && setInfo?.q ? setInfo.score / setInfo.q : 2;
  const rawScore = correct * scorePerQ;
  const maxScore = total * scorePerQ;
  const pct = maxScore > 0 ? Math.round((rawScore / maxScore) * 100) : 0;
  const sectionEval = evaluateSections(setInfo, questions, answers);
  const passed = sectionEval ? sectionEval.allPassed : (setInfo?.pass ? rawScore >= setInfo.pass : pct >= 60);

  const ringCirc = 314;
  const ringOff = Math.round(ringCirc * (1 - pct / 100));
  const ringColor = passed ? "#16a34a" : pct >= 50 ? "#d97706" : "#dc2626";

  const catMap: Record<string, { corr: number; total: number }> = {};
  questions.forEach(q => {
    const a = answers[q.id];
    if (!catMap[q.subCat]) catMap[q.subCat] = { corr: 0, total: 0 };
    catMap[q.subCat].total++;
    if (a?.sel === q.correct) catMap[q.subCat].corr++;
  });

  const catRows = Object.entries(catMap).map(([id, v]) => {
    const sc = SUBCATS.find(x => x.id === id);
    const p = v.total > 0 ? Math.round((v.corr / v.total) * 100) : 0;
    return { id, name: sc?.name || id, icon: sc?.icon || "📋", corr: v.corr, total: v.total, pct: p };
  }).sort((a, b) => a.pct - b.pct);

  // Per-continuous-group weakness analysis (for passages/conditions/tables with 2+ questions)
  const groupWeakMap = new Map<string, { title: string; corr: number; total: number; indices: number[] }>();
  questions.forEach((q, qi) => {
    const gKey = q.groupId || ((q.passage || "").trim().length >= 20 ? (q.passage || "").trim().replace(/\s+/g, " ").slice(0, 120) : "");
    if (!gKey) return;
    if (!groupWeakMap.has(gKey)) {
      const firstLine = (q.passage || "")
        .split("\n")
        .map(l => l.replace(/^#+\s*/, "").replace(/\*\*/g, "").trim())
        .find(l => l.length > 0) || "กลุ่มคำถามต่อเนื่อง";
      const cleanTitle = firstLine.length > 46 ? firstLine.slice(0, 46) + "…" : firstLine;
      groupWeakMap.set(gKey, { title: cleanTitle, corr: 0, total: 0, indices: [] });
    }
    const entry = groupWeakMap.get(gKey)!;
    entry.total += 1;
    entry.indices.push(qi + 1);
    if (answers[q.id]?.sel === q.correct) entry.corr += 1;
  });
  const groupWeakRows = Array.from(groupWeakMap.entries())
    .filter(([, v]) => v.total > 1)
    .map(([key, v]) => {
      const first = v.indices[0];
      const last = v.indices[v.indices.length - 1];
      const range = first === last ? `ข้อ ${first}` : `ข้อ ${first}–${last}`;
      const p = v.total > 0 ? Math.round((v.corr / v.total) * 100) : 0;
      return { key, title: v.title, range, corr: v.corr, total: v.total, pct: p };
    })
    .sort((a, b) => a.pct - b.pct);

  const [revFilter, setRevFilter] = useState<"all" | "wrong" | "correct">("all");

  return (
    <div style={{ paddingBottom: 48 }} className="fade-in">
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 18, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={onHome}
          style={{ padding: "8px 16px", background: "#f1f5f9", border: "1.5px solid #e2e8f0", borderRadius: 10, color: C.text2, fontSize: ".83rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
        >
          🏠 หน้าหลัก
        </button>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={onRetry}
            style={{ padding: "8px 16px", background: "#eff6ff", border: "1.5px solid #bfdbfe", borderRadius: 10, color: C.indigo, fontSize: ".83rem", fontWeight: 700, cursor: "pointer" }}
          >
            🔁 ทำใหม่
          </button>
        </div>
      </div>

      <div style={{ background: "linear-gradient(135deg,#4f46e5 0%,#7c3aed 100%)", borderRadius: 22, padding: "28px 24px", marginBottom: 16, boxShadow: "0 8px 28px rgba(79,70,229,.32)", textAlign: "center", color: "#fff" }}>
        <div style={{ fontSize: "2rem", marginBottom: 6 }}>
          {pct >= 80 ? "🏆" : pct >= 60 ? "👍" : pct >= 40 ? "📚" : "💪"}
        </div>
        <div style={{ fontWeight: 800, fontSize: "1.05rem", marginBottom: 4 }}>
          {setInfo?.name || "สรุปผลการสอบ"}
        </div>
        <div style={{ fontSize: ".78rem", opacity: 0.72, marginBottom: 20 }}>
          {new Date().toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long" })}
        </div>

        <div style={{ position: "relative", width: 130, height: 130, margin: "0 auto 14px", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="130" height="130" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke={ringColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOff}
              transform="rotate(-90 60 60)"
              style={{ transition: "stroke-dashoffset 1.2s ease", filter: "drop-shadow(0 0 6px rgba(255,255,255,.3))" }}
            />
          </svg>
          <div style={{ position: "absolute", textAlign: "center" }}>
            <div style={{ fontSize: "1.7rem", fontWeight: 900, color: "#fff", fontFamily: "'IBM Plex Mono',monospace", lineHeight: 1 }}>
              {pct}%
            </div>
            <div style={{ fontSize: ".72rem", opacity: 0.8, marginTop: 2 }}>
              {rawScore}/{maxScore}
            </div>
          </div>
        </div>

        <div style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          background: passed ? "rgba(22,163,74,.25)" : "rgba(220,38,38,.2)",
          border: `1.5px solid ${passed ? "rgba(134,239,172,.5)" : "rgba(252,165,165,.4)"}`,
          borderRadius: 99, padding: "7px 18px", fontSize: ".83rem", fontWeight: 700,
          color: passed ? "#86efac" : "#fca5a5"
        }}>
          {sectionEval
            ? (passed ? "✅ ผ่านครบทุกส่วน (ส่วนที่ 1 ≥60% · ส่วนที่ 2 ≥50% · ส่วนที่ 3 ≥60%)" : "❌ ไม่ผ่านเกณฑ์ (ต้องผ่านครบทั้ง 3 ส่วน)")
            : (passed ? "✅ ผ่านเกณฑ์" : "❌ ไม่ผ่านเกณฑ์")}
        </div>
        <div style={{ marginTop: 8, fontSize: ".74rem", opacity: 0.85, color: "#e0e7ff" }}>
          💾 บันทึกผลสอบลงในโปรไฟล์ผู้ใช้เรียบร้อยแล้ว
        </div>
        {timedOut && (
          <div style={{ marginTop: 8, fontSize: ".78rem", fontWeight: 700, color: "#fde68a" }}>
            ⏰ หมดเวลา — ระบบส่งข้อสอบให้อัตโนมัติ
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 16 }}>
        {[
          [correct, "✅ ถูก", "#f0fdf4", "#86efac", "#16a34a"],
          [wrong, "❌ ผิด", "#fef2f2", "#fca5a5", "#dc2626"],
          [skipped, "⬜ ไม่ตอบ", "#f9fafb", "#e5e7eb", C.text3],
          [formatTime(elapsedSec), "⏱️ เวลาที่ใช้", "#f5f3ff", "#ddd6fe", "#7c3aed"]
        ].map(([val, lbl, bg, bd, tc], i) => (
          <div key={i} style={{ background: bg as string, border: `1.5px solid ${bd}`, borderRadius: 14, padding: "14px 8px", textAlign: "center" }}>
            <div style={{ fontSize: "1.4rem", fontWeight: 900, color: tc as string, fontFamily: "'IBM Plex Mono',monospace", lineHeight: 1 }}>{val}</div>
            <div style={{ fontSize: ".67rem", color: C.text3, marginTop: 4 }}>{lbl}</div>
          </div>
        ))}
      </div>

      <GPA3SectionResult answers={answers} setInfo={setInfo} questions={questions} />

      <div style={{ background: "#fff", border: "1px solid #e8eaf0", borderRadius: 20, padding: 22, marginTop: 16, boxShadow: sh }}>
        <div style={{ fontWeight: 800, fontSize: ".9rem", color: C.text, marginBottom: 14 }}>📊 ผลรายหมวดวิชา</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {catRows.map((row, i) => {
            const col = row.pct >= 70 ? "#16a34a" : row.pct >= 40 ? "#d97706" : "#dc2626";
            return (
              <div key={row.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: "1rem", flexShrink: 0, width: 24 }}>{row.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: ".79rem", fontWeight: 600, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.name}</span>
                    <span style={{ fontSize: ".72rem", fontWeight: 700, color: col, flexShrink: 0, marginLeft: 6 }}>{row.pct}%</span>
                  </div>
                  <AnimBar pct={row.pct} color={col} delay={i * 80} />
                </div>
                <span style={{ fontSize: ".7rem", color: C.text3, flexShrink: 0, width: 40, textAlign: "right" }}>{row.corr}/{row.total}</span>
              </div>
            );
          })}
        </div>
      </div>

      {groupWeakRows.length > 0 && (
        <div style={{ background: "#fff", border: "1.5px solid #fde68a", borderRadius: 20, padding: 22, marginTop: 16, boxShadow: sh }}>
          <div style={{ fontWeight: 800, fontSize: ".9rem", color: "#92400e", marginBottom: 4, display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
            <span>🔗 วิเคราะห์จุดอ่อนรายกลุ่มคำถามต่อเนื่อง</span>
            <span style={{ marginLeft: "auto", fontSize: ".7rem", color: "#b45309", fontWeight: 600 }}>เรียงจากจุดอ่อนสุด</span>
          </div>
          <div style={{ fontSize: ".73rem", color: C.text2, marginBottom: 14 }}>
            สรุปความแม่นยำแยกตามแต่ละชุดเงื่อนไข ตาราง หรือบทความที่มีหลายคำถามต่อเนื่อง
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
            {groupWeakRows.map((g, i) => {
              const col = g.pct >= 70 ? "#16a34a" : g.pct >= 50 ? "#d97706" : "#dc2626";
              const tag = g.pct < 50 ? "ต้องเร่งทบทวน" : g.pct < 70 ? "ควรฝึกเพิ่ม" : "ทำได้ดี";
              return (
                <div key={g.key} style={{ background: g.pct < 50 ? "#fef2f2" : g.pct < 70 ? "#fffbeb" : "#f0fdf4", border: `1px solid ${g.pct < 50 ? "#fecaca" : g.pct < 70 ? "#fde68a" : "#bbf7d0"}`, borderRadius: 12, padding: "10px 13px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                    <span style={{ fontSize: ".79rem", fontWeight: 700, color: C.text, flex: 1, minWidth: 160 }}>
                      {g.range}: {g.title}
                    </span>
                    <span style={{ fontSize: ".68rem", fontWeight: 700, color: col, background: "#fff", border: `1px solid ${col}44`, borderRadius: 99, padding: "1px 8px", flexShrink: 0 }}>
                      {tag} · {g.corr}/{g.total} ({g.pct}%)
                    </span>
                  </div>
                  <AnimBar pct={g.pct} color={col} delay={i * 70} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ background: "#fff", border: "1px solid #e8eaf0", borderRadius: 20, padding: 22, marginTop: 16, boxShadow: sh }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
          <div style={{ fontWeight: 800, fontSize: ".9rem", color: C.text }}>📋 ตรวจทานคำตอบ</div>
          <div style={{ display: "flex", gap: 6 }}>
            {([["all", "ทั้งหมด"], ["wrong", "❌ ผิด"], ["correct", "✅ ถูก"]] as const).map(([f, l]) => (
              <Pill key={f} label={l} active={revFilter === f} onClick={() => setRevFilter(f)} />
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {questions
            .map((q, origIdx) => ({ q, origIdx }))
            .filter(({ q }) => {
              const isOk = answers[q.id]?.sel === q.correct;
              if (revFilter === "wrong") return !isOk;
              if (revFilter === "correct") return isOk;
              return true;
            })
            .map(({ q, origIdx }) => {
              const a = answers[q.id];
              const ok = a?.sel === q.correct;
              const skippedQ = a?.sel == null;
              const sc = SUBCATS.find(x => x.id === q.subCat);
              return (
                <div key={q.id} style={{
                  border: `1.5px solid ${ok ? "#86efac" : skippedQ ? "#e5e7eb" : "#fca5a5"}`,
                  background: ok ? "#f0fdf4" : skippedQ ? "#f9fafb" : "#fef2f2",
                  borderRadius: 13, padding: "13px 15px",
                  borderLeft: `4px solid ${ok ? "#16a34a" : skippedQ ? "#9ca3af" : "#dc2626"}`
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 800, fontSize: ".8rem", color: C.text }}>ข้อ {origIdx + 1}</span>
                    <span style={{ fontSize: ".66rem", background: "#f3f4f6", color: C.text3, borderRadius: 99, padding: "1px 7px" }}>{sc?.icon} {sc?.name}</span>
                    <span style={{ marginLeft: "auto", fontSize: ".76rem", fontWeight: 700, color: ok ? "#16a34a" : skippedQ ? C.text3 : "#dc2626" }}>
                      {ok ? "✅ ตอบถูก" : skippedQ ? "⬜ ไม่ได้ตอบ" : "❌ ตอบผิด"}
                    </span>
                  </div>
                  <QuestionStem text={q.text} compact />
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 6 }}>
                    {q.choices.map((ch, ci) => {
                      const isCor = ci === q.correct;
                      const isAns = a?.sel === ci;
                      if (!isCor && !isAns) return null;
                      return (
                        <div key={ci} style={{ display: "flex", alignItems: "center", gap: 7, padding: "5px 9px", borderRadius: 8, background: isCor ? "#dcfce7" : "#fee2e2", fontSize: ".8rem" }}>
                          <span style={{ fontWeight: 800, color: isCor ? "#16a34a" : "#dc2626" }}>{ALPHA[ci]}.</span>
                          <span style={{ flex: 1 }}>{ch}</span>
                          <span style={{ fontSize: ".7rem", fontWeight: 700, color: isCor ? "#166534" : "#991b1b" }}>
                            {isCor && isAns ? "✓ คำตอบของคุณ (ถูกต้อง)" : isCor ? "✓ เฉลยที่ถูก" : "✗ คำตอบของคุณ"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {q.explanation && (
                    <div style={{ fontSize: ".76rem", color: "#374151", fontStyle: "italic", marginTop: 6, padding: "6px 10px", background: "rgba(0,0,0,.035)", borderRadius: 7, whiteSpace: "pre-line", lineHeight: 1.6 }}>
                      📖 {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

// ── Admin Settings Panel ──────────────────────────────────────────────
function AdminPanel({ onClose }: { onClose: () => void }) {
  const [sheet, setSheet] = useState("");
  const [gemini, setGemini] = useState("");
  const [claude, setClaude] = useState("");
  const [showGem, setShowGem] = useState(false);
  const [showCld, setShowCld] = useState(false);
  const [saved, setSaved] = useState(false);
  const [aiPref, setAiPref] = useState("auto");
  const [syncingDb, setSyncingDb] = useState(false);
  const [syncResult, setSyncResult] = useState<string>("");
  const [syncError, setSyncError] = useState<string>("");

  const handleSyncSchema = async () => {
    setSyncingDb(true);
    setSyncResult("");
    setSyncError("");
    try {
      const res = await syncCatalogToFirestore();
      setSyncResult(`ซิงก์สำเร็จ: ExamSets ${res.examSets} ชุด · QuestionGroups ${res.questionGroups} กลุ่ม · Questions ${res.questions} ข้อ`);
    } catch (e: any) {
      setSyncError(e?.message?.includes("permission-denied") || e?.message?.includes("Missing or insufficient")
        ? "สิทธิ์ไม่เพียงพอ (ต้องเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบ)"
        : "ไม่สามารถซิงก์ข้อมูลลงฐานข้อมูลได้ กรุณาตรวจสอบการเชื่อมต่อ");
    } finally {
      setSyncingDb(false);
    }
  };

  const save = () => {
    try {
      localStorage.setItem("kpor_settings", JSON.stringify({ sheet, gemini, claude, aiPref }));
    } catch (e) {
      console.warn("Settings save error:", e);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const KeyInput = ({
    label, icon, value, onChange, show, onToggle, placeholder, hint, link, linkLabel
  }: any) => (
    <div>
      <Label t={`${icon} ${label}`} />
      <div style={{ position: "relative" }}>
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            width: "100%", padding: "9px 40px 9px 12px", background: "#f9fafb",
            border: `1.5px solid ${C.border}`, borderRadius: 9, fontSize: ".84rem",
            fontFamily: "'Sarabun',sans-serif", outline: "none", color: C.text,
            boxSizing: "border-box"
          }}
        />
        <button
          type="button"
          onClick={onToggle}
          style={{
            position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
            background: "none", border: "none", cursor: "pointer", color: C.text3,
            fontSize: ".82rem", padding: "2px 4px"
          }}
        >
          {show ? "🔒" : "👁"}
        </button>
      </div>
      <div style={{ fontSize: ".71rem", color: C.text3, marginTop: 4, display: "flex", gap: 6 }}>
        {hint}
        {link && <a href={link} target="_blank" rel="noreferrer" style={{ color: C.indigo, textDecoration: "none", fontWeight: 600 }}>{linkLabel} ↗</a>}
      </div>
    </div>
  );

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 1000, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "20px 16px", overflowY: "auto", backdropFilter: "blur(4px)" }}>
      <div className="slide-up" style={{ background: "#fff", borderRadius: 22, width: "100%", maxWidth: 680, boxShadow: shLg, overflow: "hidden" }}>
        <div style={{ background: "linear-gradient(135deg,#4f46e5,#6d28d9)", padding: "18px 22px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ color: "#fff", fontWeight: 800, fontSize: "1.02rem" }}>⚙️ Admin Settings</div>
            <div style={{ color: "rgba(255,255,255,.7)", fontSize: ".78rem", marginTop: 2 }}>ตั้งค่าระบบ · API Keys · การเชื่อมต่อ</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "rgba(255,255,255,.15)", border: "none", borderRadius: 9, color: "#fff", padding: "6px 12px", fontSize: ".82rem", cursor: "pointer", fontWeight: 600 }}
          >
            ✕ ปิด
          </button>
        </div>

        <div style={{ padding: 22, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ background: "#f8faff", border: "1.5px solid #dbeafe", borderRadius: 14, padding: 16 }}>
            <div style={{ fontWeight: 800, fontSize: ".85rem", color: C.blue, marginBottom: 10, display: "flex", alignItems: "center", gap: 7 }}>
              📊 เชื่อมต่อ Google Sheet
            </div>
            <Label t="Google Sheet URL หรือ Sheet ID" />
            <input
              type="text"
              value={sheet}
              onChange={e => setSheet(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/... หรือ Sheet ID"
              style={{ width: "100%", padding: "9px 12px", background: "#fff", border: `1.5px solid ${C.border}`, borderRadius: 9, fontSize: ".83rem", fontFamily: "'Sarabun',sans-serif", outline: "none", color: C.text, boxSizing: "border-box" }}
            />
            <div style={{ fontSize: ".71rem", color: C.text3, marginTop: 4 }}>วาง URL ทั้งหมด หรือเฉพาะ Sheet ID ก็ได้ · ระบบจะ extract อัตโนมัติ</div>
          </div>

          <div style={{ background: "#fafaf8", border: "1.5px solid #e5e7eb", borderRadius: 14, padding: 16 }}>
            <div style={{ fontWeight: 800, fontSize: ".85rem", color: C.text, marginBottom: 12, display: "flex", alignItems: "center", gap: 7 }}>
              🤖 ตั้งค่า AI API Keys
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <KeyInput
                label="Gemini API Key"
                icon="✨"
                value={gemini}
                onChange={setGemini}
                show={showGem}
                onToggle={() => setShowGem(!showGem)}
                placeholder="AIza..."
                hint="จาก Google AI Studio"
                link="https://aistudio.google.com/app/apikey"
                linkLabel="รับ Key"
              />
              <KeyInput
                label="Claude API Key"
                icon="🧠"
                value={claude}
                onChange={setClaude}
                show={showCld}
                onToggle={() => setShowCld(!showCld)}
                placeholder="sk-ant-..."
                hint="จาก Anthropic Console"
                link="https://console.anthropic.com/settings/keys"
                linkLabel="รับ Key"
              />
            </div>
            <div style={{ marginTop: 14 }}>
              <Label t="AI Provider ที่ใช้งาน" />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[["auto", "🔀 Auto (แนะนำ)"], ["gemini", "✨ Gemini"], ["claude", "🧠 Claude"]].map(([v, l]) => (
                  <Pill key={v} label={l} active={aiPref === v} onClick={() => setAiPref(v)} />
                ))}
              </div>
              <div style={{ fontSize: ".71rem", color: C.text3, marginTop: 5 }}>Auto = ใช้ Gemini ก่อน → ถ้าไม่มี Key จึงใช้ Claude</div>
            </div>
          </div>

          <div style={{ background: "#f0fdf4", border: "1.5px solid #bbf7d0", borderRadius: 14, padding: 16 }}>
            <div style={{ fontWeight: 800, fontSize: ".85rem", color: "#166534", marginBottom: 8, display: "flex", alignItems: "center", gap: 7 }}>
              🗄️ โครงสร้างฐานข้อมูลเชิงสัมพันธ์ (6 ตาราง · 3NF)
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, fontSize: ".74rem", color: "#14532d", marginBottom: 12 }}>
              <div>• <strong>Users</strong> — ผู้ใช้งาน & วุฒิการศึกษา</div>
              <div>• <strong>ExamSets</strong> — ชุดข้อสอบ & เกณฑ์ผ่าน</div>
              <div>• <strong>QuestionGroups</strong> — บทความ/เงื่อนไข</div>
              <div>• <strong>Questions</strong> — คลังข้อสอบรายข้อ</div>
              <div>• <strong>ExamAttempts</strong> — ประวัติการสอบ</div>
              <div>• <strong>AttemptAnswers</strong> — คำตอบรายข้อ</div>
            </div>
            {syncResult && (
              <div style={{ background: "#dcfce7", border: "1px solid #86efac", borderRadius: 8, padding: "8px 10px", fontSize: ".76rem", color: "#166534", marginBottom: 10 }}>
                ✅ {syncResult}
              </div>
            )}
            {syncError && (
              <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 8, padding: "8px 10px", fontSize: ".76rem", color: C.red, marginBottom: 10 }}>
                ⚠️ {syncError}
              </div>
            )}
            <button
              type="button"
              onClick={handleSyncSchema}
              disabled={syncingDb}
              style={{
                width: "100%", padding: "9px 12px", background: "#16a34a", border: "none", borderRadius: 9,
                color: "#fff", fontWeight: 700, fontSize: ".8rem", cursor: syncingDb ? "wait" : "pointer",
                opacity: syncingDb ? 0.7 : 1
              }}
            >
              {syncingDb ? "กำลังซิงก์ข้อมูล..." : "☁️ ซิงก์ ExamSets / QuestionGroups / Questions ลงฐานข้อมูล"}
            </button>
          </div>

          {saved && (
            <div style={{ background: "#f0fdf4", border: "1.5px solid #86efac", borderRadius: 10, padding: "10px 14px", color: "#166534", fontWeight: 700, fontSize: ".83rem", textAlign: "center" }}>
              ✅ บันทึกสำเร็จ — ตั้งค่า API Keys ในระบบแล้ว
            </div>
          )}
          <button
            type="button"
            onClick={save}
            style={{
              padding: "12px 0", background: C.indigo, border: "none", borderRadius: 11,
              color: "#fff", fontWeight: 800, fontSize: ".9rem", cursor: "pointer",
              transition: "all .15s", boxShadow: "0 4px 14px rgba(79,70,229,.3)"
            }}
          >
            💾 บันทึกการตั้งค่าทั้งหมด
          </button>
        </div>
      </div>
    </div>
  );
}

// ── SubcatDropdown (Workshop) ─────────────────────────────────────────
function SubcatDropdown({ onAdd, existingIds }: { onAdd: (cats: any[]) => void; existingIds: string[] }) {
  const [open, setOpen] = useState(false);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const ref = useRef<HTMLDivElement>(null);
  const groups: Record<string, typeof SUBCATS> = {};
  SUBCATS.forEach(c => {
    if (!groups[c.g]) groups[c.g] = [];
    groups[c.g].push(c);
  });
  const avail = SUBCATS.filter(c => !existingIds.includes(c.id));

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const toggle = (id: string) => {
    const n = new Set(ticked);
    n.has(id) ? n.delete(id) : n.add(id);
    setTicked(n);
  };

  const doAdd = () => {
    const toAdd = SUBCATS.filter(c => ticked.has(c.id) && !existingIds.includes(c.id));
    if (toAdd.length) {
      onAdd(toAdd);
      setTicked(new Set());
      setOpen(false);
    }
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "9px 12px", background: open ? "#fff" : "#f9fafb",
          border: `1.5px solid ${open ? C.indigo : C.border}`, borderRadius: open ? "9px 9px 0 0" : 9,
          color: ticked.size > 0 ? C.indigo : C.text3, fontFamily: "'Sarabun',sans-serif", fontSize: ".85rem", cursor: "pointer"
        }}
      >
        <span>{ticked.size > 0 ? `เลือกแล้ว ${ticked.size} หมวด` : "— เลือกหมวดวิชาที่ต้องการ —"}</span>
        <span style={{ fontSize: ".65rem", transform: open ? "rotate(180deg)" : "none", transition: "transform .2s", display: "inline-block" }}>▼</span>
      </button>

      {open && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "#fff", border: `1.5px solid ${C.indigo}`, borderTop: "none", borderRadius: "0 0 10px 10px", zIndex: 400, boxShadow: shLg }}>
          <div style={{ display: "flex", gap: 6, padding: "8px 10px", background: "#f9fafb", borderBottom: `1px solid ${C.border}`, alignItems: "center" }}>
            <button type="button" onClick={() => setTicked(new Set(avail.map(c => c.id)))} style={{ padding: "3px 9px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 6, color: C.text2, fontSize: ".71rem", cursor: "pointer" }}>เลือกทั้งหมด</button>
            <button type="button" onClick={() => setTicked(new Set())} style={{ padding: "3px 9px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 6, color: C.text2, fontSize: ".71rem", cursor: "pointer" }}>ยกเลิก</button>
            <button type="button" onClick={doAdd} style={{ padding: "5px 13px", background: C.purple, border: "none", borderRadius: 7, color: "#fff", fontSize: ".76rem", fontWeight: 700, cursor: "pointer", marginLeft: "auto" }}>
              ＋ เพิ่ม {ticked.size > 0 && `(${ticked.size})`}
            </button>
          </div>
          <div style={{ maxHeight: 190, overflowY: "auto", padding: 6 }}>
            {Object.keys(groups).map(g => (
              <div key={g}>
                <div style={{ fontSize: ".66rem", fontWeight: 700, color: C.text3, textTransform: "uppercase", letterSpacing: ".6px", padding: "6px 8px 3px" }}>{g}</div>
                {groups[g].filter(c => !existingIds.includes(c.id)).map(c => (
                  <div key={c.id} onClick={() => toggle(c.id)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 7, cursor: "pointer", background: ticked.has(c.id) ? "#f5f3ff" : "transparent" }}>
                    <input type="checkbox" checked={ticked.has(c.id)} onChange={() => {}} style={{ width: 14, height: 14, accentColor: C.indigo, cursor: "pointer", flexShrink: 0 }} onClick={e => e.stopPropagation()} />
                    <span style={{ fontSize: ".85rem" }}>{c.icon}</span>
                    <span style={{ fontSize: ".8rem", color: C.text }}>{c.name}</span>
                  </div>
                ))}
              </div>
            ))}
            {avail.length === 0 && <div style={{ textAlign: "center", padding: 12, color: C.text3, fontSize: ".8rem" }}>เลือกครบทุกหมวดแล้ว</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Workshop Card ─────────────────────────────────────────────────────
function WorkshopCard({ onStart }: { onStart: (info: any) => void }) {
  const [wkName, setWkName] = useState("");
  const [items, setItems] = useState<{ id: string; name: string; icon: string; count: number }[]>([]);
  const [timePill, setTimePill] = useState("60");
  const [customTime, setCustomTime] = useState("");
  const [instantReveal, setInstantReveal] = useState(true);

  const addItems = (cats: any[]) => setItems(prev => {
    const ex = new Set(prev.map(p => p.id));
    return [...prev, ...cats.filter(c => !ex.has(c.id)).map(c => ({ ...c, count: 10 }))];
  });
  const remove = (id: string) => setItems(prev => prev.filter(i => i.id !== id));
  const updCount = (id: string, v: any) => setItems(prev => prev.map(i => i.id === id ? { ...i, count: Math.max(1, parseInt(v) || 1) } : i));
  const totalQ = items.reduce((s, i) => s + i.count, 0);
  const time = timePill === "custom" ? (parseInt(customTime) || 60) : parseInt(timePill);

  return (
    <ModeCard
      accent={C.purple}
      topContent={
        <>
          <div style={{ fontSize: "1.8rem", marginBottom: 8 }}>🛠️</div>
          <div style={{ fontSize: ".97rem", fontWeight: 800, color: C.text }}>แบบฝึกหัดกำหนดเอง</div>
          <div style={{ fontSize: ".77rem", color: C.text2, marginTop: 3, lineHeight: 1.5 }}>เลือกหมวด → เพิ่มลงรายการ → ระบุจำนวนข้อ</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 9 }}>
            <Badge t="🎯 เลือกหมวด" /><Badge t="📝 ระบุจำนวนต่อหมวด" /><Badge t="⏱️ กำหนดเวลา" />
          </div>
        </>
      }
    >
      <div>
        <Label t="ชื่อแบบฝึกหัด" />
        <input
          value={wkName}
          onChange={e => setWkName(e.target.value)}
          placeholder="เช่น ทบทวนก่อนสอบ"
          style={{ width: "100%", padding: "9px 12px", background: "#f9fafb", border: `1.5px solid ${C.border}`, borderRadius: 9, fontSize: ".86rem", fontFamily: "'Sarabun',sans-serif", outline: "none", color: C.text, boxSizing: "border-box" }}
        />
      </div>
      <div>
        <Label t="เพิ่มหมวดวิชา" />
        <SubcatDropdown onAdd={addItems} existingIds={items.map(i => i.id)} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, minHeight: 48 }}>
        {items.length === 0 ? (
          <div style={{ textAlign: "center", padding: "14px 0", color: C.text3, fontSize: ".77rem", fontStyle: "italic", background: "#fafafa", borderRadius: 9, border: `1.5px dashed ${C.border}` }}>
            ยังไม่มีหมวดวิชา — เพิ่มจาก Dropdown ด้านบน
          </div>
        ) : (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 175, overflowY: "auto" }}>
              {items.map((item, idx) => (
                <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 10px", background: "#f5f3ff", border: "1.5px solid #ddd6fe", borderRadius: 10 }}>
                  <span style={{ flexShrink: 0, width: 20, height: 20, borderRadius: "50%", background: C.purple, color: "#fff", fontSize: ".66rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{idx + 1}</span>
                  <span style={{ fontSize: ".9rem", flexShrink: 0 }}>{item.icon}</span>
                  <span style={{ fontSize: ".78rem", color: "#5b21b6", fontWeight: 600, flex: 1, lineHeight: 1.3 }}>{item.name}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                    <button type="button" onClick={() => updCount(item.id, item.count - 1)} style={{ width: 22, height: 22, borderRadius: 6, border: "1px solid #ddd6fe", background: "#ede9fe", color: C.purple, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
                    <input
                      type="number"
                      value={item.count}
                      min={1}
                      max={100}
                      onChange={e => updCount(item.id, e.target.value)}
                      style={{ width: 38, padding: "2px 4px", textAlign: "center", border: "1px solid #ddd6fe", borderRadius: 6, fontSize: ".78rem", fontFamily: "'IBM Plex Mono',monospace", fontWeight: 700, color: C.purple, background: "#fff", outline: "none" }}
                    />
                    <button type="button" onClick={() => updCount(item.id, item.count + 1)} style={{ width: 22, height: 22, borderRadius: 6, border: "1px solid #ddd6fe", background: "#ede9fe", color: C.purple, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
                    <span style={{ fontSize: ".68rem", color: "#7c3aed", marginLeft: 2 }}>ข้อ</span>
                  </div>
                  <button type="button" onClick={() => remove(item.id)} style={{ flexShrink: 0, width: 20, height: 20, borderRadius: "50%", background: "#e8e1ff", border: "none", color: C.purple, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".8rem" }}>×</button>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 12px", background: "#ede9fe", borderRadius: 8, fontSize: ".75rem", color: C.purple, fontWeight: 700 }}>
              <span>{items.length} หมวดวิชา</span><span>📝 รวม {totalQ} ข้อ</span>
            </div>
          </>
        )}
      </div>
      <div>
        <Label t="เวลาทำข้อสอบ" />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: timePill === "custom" ? 7 : 0 }}>
          {[["0", "ไม่จำกัด"], ["30", "30 น."], ["60", "60 น."], ["90", "90 น."], ["custom", "กำหนดเอง"]].map(([v, l]) => (
            <Pill key={v} label={l} active={timePill === v} color={C.purple} onClick={() => setTimePill(v)} />
          ))}
        </div>
        {timePill === "custom" && (
          <input
            type="number"
            value={customTime}
            onChange={e => setCustomTime(e.target.value)}
            placeholder="ระบุจำนวนนาที"
            style={{ width: "100%", padding: "8px 12px", background: "#f9fafb", border: `1.5px solid ${C.border}`, borderRadius: 8, fontSize: ".85rem", fontFamily: "'Sarabun',sans-serif", outline: "none", marginTop: 2, boxSizing: "border-box" }}
          />
        )}
      </div>
      <div>
        <Label t="รูปแบบการแสดงเฉลย" />
        <div style={{ display: "flex", gap: 6, background: "#f1f5f9", padding: 4, borderRadius: 11 }}>
          <button
            type="button"
            onClick={() => setInstantReveal(true)}
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: 8,
              border: "none",
              background: instantReveal ? C.purple : "transparent",
              color: instantReveal ? "#fff" : C.text2,
              fontWeight: instantReveal ? 800 : 600,
              fontSize: ".81rem",
              cursor: "pointer",
              transition: "all .15s"
            }}
          >
            ✅ แสดงเฉลยทันที
          </button>
          <button
            type="button"
            onClick={() => setInstantReveal(false)}
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: 8,
              border: "none",
              background: !instantReveal ? "#1e293b" : "transparent",
              color: !instantReveal ? "#fff" : C.text2,
              fontWeight: !instantReveal ? 800 : 600,
              fontSize: ".81rem",
              cursor: "pointer",
              transition: "all .15s"
            }}
          >
            🔒 ไม่แสดงเฉลย
          </button>
        </div>
        <div style={{ fontSize: ".72rem", color: C.text2, marginTop: 5, lineHeight: 1.45 }}>
          {instantReveal
            ? "ตรวจคำตอบและแสดงเฉลย/คำอธิบายทันทีหลังตอบแต่ละข้อ"
            : "ซ่อนเฉลยระหว่างทำ และสรุปคะแนนพร้อมเฉลยทั้งหมดหลังส่งข้อสอบ"}
        </div>
      </div>
      <StartBtn
        color={C.purple}
        onClick={() => items.length > 0 && onStart({
          id: "workshop_custom",
          workshopItems: items.map(i => ({ id: i.id, count: i.count })),
          time: timePill === "0" ? null : time,
          name: wkName.trim() || "แบบฝึกหัดกำหนดเอง",
          q: totalQ,
          score: totalQ * 2,
          pass: Math.ceil(totalQ * 2 * 0.6),
          pct: "60%",
          instantReveal
        })}
        label={
          items.length > 0
            ? `▶ เริ่มแบบฝึกหัด — ${totalQ} ข้อ${timePill === "0" ? "" : ` · ${time} น.`} · ${instantReveal ? "เฉลยทันที" : "ไม่แสดงเฉลย"}`
            : "▶ เริ่มแบบฝึกหัด"
        }
        disabled={items.length === 0}
      />
    </ModeCard>
  );
}

// ── Weakness Card ─────────────────────────────────────────────────────
function WeaknessCard({ data, loading }: { data: { name: string; acc: number; total: number; correct: number }[]; loading: boolean }) {
  if (loading) {
    return (
      <div style={{ background: "#fff", border: "1px solid #e8eaf0", borderRadius: 18, boxShadow: sh, padding: 22, marginTop: 14, textAlign: "center", color: C.text3, fontSize: ".82rem" }}>
        กำลังโหลดสถิติ...
      </div>
    );
  }
  if (!data || data.length === 0) {
    return (
      <div style={{ background: "#fff", border: "1px solid #e8eaf0", borderRadius: 18, boxShadow: sh, padding: 22, marginTop: 14, textAlign: "center" }}>
        <div style={{ fontWeight: 800, fontSize: ".9rem", color: C.text, marginBottom: 6 }}>📊 วิเคราะห์จุดอ่อนของคุณ</div>
        <div style={{ fontSize: ".8rem", color: C.text3 }}>ยังไม่มีข้อมูล — ลองทำข้อสอบสักชุดก่อน แล้วกลับมาดูจุดอ่อนของคุณที่นี่</div>
      </div>
    );
  }
  return (
    <div style={{ background: "#fff", border: "1px solid #e8eaf0", borderRadius: 18, boxShadow: sh, padding: 22, marginTop: 14 }}>
      <div style={{ fontWeight: 800, fontSize: ".9rem", color: C.text, marginBottom: 18, display: "flex", alignItems: "center", gap: 7 }}>
        📊 วิเคราะห์จุดอ่อนของคุณ
        <span style={{ marginLeft: "auto", fontSize: ".73rem", color: C.text3, fontWeight: 400 }}>อิงจากผลการสอบล่าสุด</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 28px" }}>
        {data.map((w, i) => {
          const col = w.acc < 50 ? C.red : w.acc < 70 ? "#d97706" : C.green;
          return (
            <div key={w.name}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, alignItems: "center" }}>
                <span style={{ fontSize: ".81rem", color: C.text, fontWeight: 600 }}>{w.name}</span>
                <span style={{ fontSize: ".75rem", fontWeight: 700, fontFamily: "'IBM Plex Mono',monospace", color: col }}>{w.acc}%</span>
              </div>
              <AnimBar pct={w.acc} color={col} delay={i * 100} />
              <div style={{ fontSize: ".69rem", color: C.text3, marginTop: 3 }}>ทำ {w.total} ข้อ · ถูก {w.correct} ข้อ</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── History / Stats screen ───────────────────────────────────────────
function HistoryScreen({ userId, onBack }: { userId?: string | null; onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [topicStats, setTopicStats] = useState<{ name: string; acc: number; total: number; correct: number }[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (!userId) { setLoading(false); return; }
    (async () => {
      setLoading(true);
      const prof = await getUserProfile(userId);
      const att = await getUserAttempts(userId);
      if (cancelled) return;
      setProfile(prof);
      setAttempts(att);

      // Compute real per-subcategory weakness stats from normalized AttemptAnswers
      const stats = await computeWeaknessStats(userId, att);
      if (cancelled) return;
      setTopicStats(stats);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [userId]);

  const recentScores = [...attempts].reverse().slice(-10);

  return (
    <div style={{ padding: "20px 0 48px" }} className="fade-in">
      <button
        type="button"
        onClick={onBack}
        style={{ marginBottom: 16, padding: "6px 14px", background: "#f9fafb", border: `1px solid ${C.border}`, borderRadius: 9, color: C.text2, fontSize: ".82rem", cursor: "pointer" }}
      >
        ← กลับ
      </button>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
        <div style={{ fontWeight: 800, fontSize: "1.15rem", color: C.text }}>📈 สถิติและประวัติการสอบ</div>
        {userId && profile && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: ".76rem", color: C.text2 }}>
            <span>วุฒิการศึกษา:</span>
            <select
              value={profile.education_level || ""}
              onChange={async e => {
                const lvl = e.target.value as EducationLevel;
                if (!lvl) return;
                setProfile(p => (p ? { ...p, education_level: lvl } : p));
                await updateUserEducationLevel(userId, lvl);
              }}
              style={{ padding: "4px 8px", borderRadius: 8, border: `1px solid ${C.border}`, background: "#fff", fontSize: ".76rem", color: C.text }}
            >
              <option value="">กรุณาเลือก</option>
              {EDUCATION_LEVELS.map(lvl => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px 0", color: C.text3 }}>กำลังโหลด...</div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 18 }}>
            {[
              [profile?.total_attempts ?? attempts.length, "ครั้งที่สอบแล้ว", C.indigo],
              [profile?.best_score ?? (attempts.length ? Math.max(...attempts.map(a => a.score)) : 0), "คะแนนสูงสุด", C.green],
              [profile?.total_exp ?? (attempts.reduce((s, a) => s + (a.exp_gained || 0), 0)), "EXP สะสม", "#b45309"]
            ].map(([val, label, col]) => (
              <div key={label as string} style={{ background: "#fff", border: "1px solid #e8eaf0", borderRadius: 16, padding: "16px 12px", textAlign: "center", boxShadow: sh }}>
                <div style={{ fontSize: "1.5rem", fontWeight: 900, color: col as string, fontFamily: "'IBM Plex Mono',monospace" }}>{val}</div>
                <div style={{ fontSize: ".72rem", color: C.text3, marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>

          {recentScores.length > 0 && (
            <div style={{ background: "#fff", border: "1px solid #e8eaf0", borderRadius: 18, boxShadow: sh, padding: 20, marginBottom: 14 }}>
              <div style={{ fontWeight: 800, fontSize: ".88rem", color: C.text, marginBottom: 14 }}>แนวโน้มคะแนน (ร้อยละ)</div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80 }}>
                {recentScores.map((a, i) => {
                  const pct = a.total_questions ? Math.round((a.score / a.total_questions) * 100) : 0;
                  const col = pct < 50 ? C.red : pct < 70 ? "#d97706" : C.green;
                  return (
                    <div key={a.id || i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                      <div style={{ fontSize: ".62rem", color: C.text3, fontFamily: "'IBM Plex Mono',monospace" }}>{pct}%</div>
                      <div style={{ width: "100%", height: Math.max(4, pct * 0.6), background: col, borderRadius: "4px 4px 0 0", transition: "height .4s ease" }} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <WeaknessCard data={topicStats} loading={false} />

          <div style={{ marginTop: 18 }}>
            <div style={{ fontWeight: 800, fontSize: ".9rem", color: C.text, marginBottom: 10 }}>ประวัติการสอบล่าสุด</div>
            {attempts.length === 0 ? (
              <div style={{ textAlign: "center", padding: "24px 0", color: C.text3, fontSize: ".82rem", background: "#fff", borderRadius: 14, border: `1px solid ${C.border}` }}>
                ยังไม่มีประวัติการสอบ
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {attempts.map(a => {
                  const pct = a.score_percentage != null
                    ? Math.round(a.score_percentage)
                    : (a.total_questions ? Math.round((a.score / a.total_questions) * 100) : 0);
                  const passed = a.is_passed != null ? a.is_passed : pct >= 60;
                  const col = pct < 50 ? C.red : pct < 70 ? "#d97706" : C.green;
                  const dt = a.finished_at ? new Date(a.finished_at) : null;
                  return (
                    <div key={a.id || a.finished_at} style={{ background: "#fff", border: "1px solid #e8eaf0", borderRadius: 14, padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: sh }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 700, fontSize: ".85rem", color: C.text }}>{MODE_LABEL[a.mode] || a.mode}</span>
                          <span style={{ fontSize: ".65rem", fontWeight: 700, padding: "1px 7px", borderRadius: 99, background: passed ? "#dcfce7" : "#fee2e2", color: passed ? "#166534" : "#991b1b" }}>
                            {passed ? "ผ่าน" : "ไม่ผ่าน"}
                          </span>
                        </div>
                        <div style={{ fontSize: ".72rem", color: C.text3, marginTop: 2 }}>
                          {dt ? dt.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-"}
                          {a.duration_seconds != null && ` · ${formatTime(a.duration_seconds)}`}
                          {a.set_id && ` · ชุด ${a.set_id}`}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 800, fontSize: "1rem", color: col, fontFamily: "'IBM Plex Mono',monospace" }}>{a.score}/{a.total_score ?? a.total_questions}</div>
                        <div style={{ fontSize: ".7rem", color: C.text3 }}>{pct}%</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── Safe Markdown Table & Passage Renderer (no raw HTML) ─────────────
function renderInlineBold(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`${keyPrefix}_${i}`} style={{ fontWeight: 800, color: "#0f172a" }}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={`${keyPrefix}_${i}`}>{part}</React.Fragment>;
  });
}

function parseTableAlign(cell: string): "left" | "center" | "right" {
  const t = cell.trim();
  if (t.startsWith(":") && t.endsWith(":")) return "center";
  if (t.endsWith(":")) return "right";
  return "left";
}

function splitPipeRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split("|").map(c => c.trim());
}

function normalizePassageText(raw: string): string {
  // Handle both multi-line and single-line concatenated markdown like "### Title| A | B || :--- | :---: || 1 | 2 |"
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/(#{1,3}\s+[^\n|]+?)(\s*\|)/g, "$1\n$2")
    .replace(/\|\|/g, "|\n|");
}

function PassageRenderer({ text }: { text: string }) {
  const normalized = normalizePassageText(text);
  const lines = normalized.split("\n");
  const blocks: React.ReactNode[] = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    // Markdown heading
    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <div
          key={`h_${blockKey++}`}
          style={{
            fontSize: ".92rem",
            fontWeight: 800,
            color: "#1e3a8a",
            marginBottom: 8,
            display: "flex",
            alignItems: "center",
            gap: 6
          }}
        >
          <span style={{ width: 4, height: 15, borderRadius: 99, background: "#4f46e5", display: "inline-block", flexShrink: 0 }} />
          <span>{renderInlineBold(headingMatch[1], `hb_${blockKey}`)}</span>
        </div>
      );
      i++;
      continue;
    }

    // Markdown pipe table (header + separator + body rows)
    const isPipeLine = (s: string) => s.includes("|") && s.trim().length > 2;
    const isSepLine = (s: string) => {
      const cells = splitPipeRow(s);
      return cells.length >= 2 && cells.every(c => /^:?-{2,}:?$/.test(c.trim()));
    };

    if (isPipeLine(line) && i + 1 < lines.length && isSepLine(lines[i + 1].trim())) {
      const headers = splitPipeRow(line);
      const aligns = splitPipeRow(lines[i + 1]).map(parseTableAlign);
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && isPipeLine(lines[i].trim())) {
        bodyRows.push(splitPipeRow(lines[i].trim()));
        i++;
      }

      blocks.push(
        <div
          key={`tbl_${blockKey++}`}
          style={{
            overflowX: "auto",
            marginTop: 6,
            marginBottom: 10,
            borderRadius: 12,
            border: "1.5px solid #cbd5e1",
            background: "#fff",
            boxShadow: "0 1px 4px rgba(15,23,42,.05)"
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".86rem", fontVariantNumeric: "tabular-nums" }}>
            <thead>
              <tr style={{ background: "linear-gradient(135deg,#1e3a8a,#1d4ed8)", color: "#fff" }}>
                {headers.map((h, ci) => (
                  <th
                    key={ci}
                    style={{
                      padding: "10px 14px",
                      fontWeight: 800,
                      textAlign: aligns[ci] || "left",
                      borderRight: ci < headers.length - 1 ? "1px solid rgba(255,255,255,.18)" : "none",
                      whiteSpace: "nowrap"
                    }}
                  >
                    {renderInlineBold(h, `th_${blockKey}_${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, ri) => {
                const firstCell = (row[0] || "").trim();
                const isTotalRow = /^(รวม|รวมทั้งหมด|Total)/i.test(firstCell);
                return (
                  <tr
                    key={ri}
                    style={{
                      background: isTotalRow ? "#eff6ff" : ri % 2 === 1 ? "#f8fafc" : "#ffffff",
                      borderTop: isTotalRow ? "2px solid #93c5fd" : "1px solid #e2e8f0"
                    }}
                  >
                    {headers.map((_, ci) => (
                      <td
                        key={ci}
                        style={{
                          padding: "9px 14px",
                          textAlign: aligns[ci] || (ci === 0 ? "left" : "center"),
                          fontWeight: isTotalRow ? 800 : ci === 0 ? 600 : 500,
                          color: isTotalRow ? "#1e3a8a" : "#1e293b",
                          borderRight: ci < headers.length - 1 ? "1px solid #e2e8f0" : "none",
                          whiteSpace: ci === 0 ? "normal" : "nowrap"
                        }}
                      >
                        {renderInlineBold(row[ci] ?? "", `td_${blockKey}_${ri}_${ci}`)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Normal paragraph line
    blocks.push(
      <div key={`p_${blockKey++}`} style={{ fontSize: ".88rem", lineHeight: 1.85, color: "#1e3a8a", marginBottom: 4 }}>
        {renderInlineBold(rawLine, `pb_${blockKey}`)}
      </div>
    );
    i++;
  }

  return <div>{blocks}</div>;
}

function normalizeQuestionText(raw: string): string {
  let s = (raw || "").replace(/\r\n/g, "\n");
  if (s.includes("(ก)") && s.includes("(ข)")) {
    s = s.replace(/\s+(\([กขคงจฉ]\))/g, "\n$1");
  }
  if (s.includes("(1)") && s.includes("(2)")) {
    s = s.replace(/\s+(\([1-6]\))/g, "\n$1");
  }
  if (s.includes("ข้อสรุปที่ 1") && s.includes("ข้อสรุปที่ 2")) {
    s = s.replace(/\s+(ข้อสรุปที่\s*\d+)/g, "\n$1");
  }
  return s;
}

function QuestionStem({ text, compact = false }: { text: string; compact?: boolean }) {
  const normalized = normalizeQuestionText(text);
  const lines = normalized.split("\n").map(l => l.trim()).filter(Boolean);

  if (lines.length <= 1) {
    return (
      <div style={{ fontSize: compact ? ".85rem" : ".96rem", lineHeight: compact ? 1.55 : 1.8, color: C.text, fontWeight: compact ? 600 : 700, marginBottom: compact ? 8 : 18 }}>
        {normalized}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: compact ? 5 : 8, marginBottom: compact ? 10 : 18 }}>
      {lines.map((line, i) => {
        const clauseMatch = line.match(/^(\([ก-ฮ0-9]+\))\s*(.+)$/);
        if (clauseMatch) {
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                padding: compact ? "5px 9px" : "8px 12px",
                borderRadius: 9,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                fontSize: compact ? ".83rem" : ".93rem",
                lineHeight: 1.65,
                color: C.text,
                fontWeight: 600
              }}
            >
              <span
                style={{
                  flexShrink: 0,
                  fontWeight: 800,
                  color: "#1e40af",
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  borderRadius: 6,
                  padding: "1px 7px",
                  fontSize: compact ? ".76rem" : ".82rem",
                  lineHeight: 1.5
                }}
              >
                {clauseMatch[1]}
              </span>
              <span style={{ flex: 1 }}>{clauseMatch[2]}</span>
            </div>
          );
        }

        const conclMatch = line.match(/^(ข้อสรุปที่\s*\d+\s*:)\s*(.+)$/);
        if (conclMatch) {
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 7,
                padding: compact ? "4px 9px" : "7px 12px",
                borderRadius: 9,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                fontSize: compact ? ".83rem" : ".94rem",
                lineHeight: 1.65,
                color: C.text,
                fontWeight: 600
              }}
            >
              <span style={{ fontWeight: 800, color: "#1e3a8a", flexShrink: 0 }}>{conclMatch[1]}</span>
              <span style={{ flex: 1 }}>{conclMatch[2]}</span>
            </div>
          );
        }

        return (
          <div
            key={i}
            style={{
              fontSize: compact ? ".85rem" : ".96rem",
              lineHeight: compact ? 1.55 : 1.75,
              color: C.text,
              fontWeight: compact ? 700 : 800
            }}
          >
            {line}
          </div>
        );
      })}
    </div>
  );
}

// ── Exam Screen ───────────────────────────────────────────────────────
function ExamScreen({
  mode,
  setInfo,
  onBack,
  onSavedExit,
  resumeSession,
  session
}: {
  mode: string;
  setInfo: ExamSetSpec | null;
  onBack: () => void;
  onSavedExit?: (savedQuestionNum: number, totalQuestions: number) => void;
  resumeSession?: SavedSimulationSession | null;
  session: AuthSession;
}) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, UserAnswerRecord>>({});
  const [aiText, setAiText] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [savedAttempt, setSavedAttempt] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [savingExit, setSavingExit] = useState(false);
  const [resumedBanner, setResumedBanner] = useState<{ qNum: number; answered: number; total: number } | null>(null);
  const startTimeRef = useRef<string>(new Date().toISOString());

  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loadingQ, setLoadingQ] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const isWorkshopMode = mode === "workshop";
  const isArchiveMode = mode === "archive";
  const isCategoryMode = mode === "category";
  const isPractice = mode === "practice" || ((isWorkshopMode || isArchiveMode || isCategoryMode) && setInfo?.instantReveal === true);
  const isUntimed = mode === "practice" || setInfo?.time === null;
  const isSimMode = mode === "simulation" && !isPractice;
  const canSaveExit = isSimMode || isArchiveMode || isCategoryMode;
  const targetSessionId = isCategoryMode ? SAVED_CATEGORY_SESSION_ID : (isArchiveMode ? SAVED_ARCHIVE_SESSION_ID : SAVED_SIM_SESSION_ID);

  const durationSec = (setInfo?.time || DEFAULT_EXAM_MIN) * 60;
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [flagged, setFlagged] = useState(() => new Set<string>());

  useEffect(() => {
    let cancelled = false;
    setLoadingQ(true);
    setLoadError(false);

    if (canSaveExit && resumeSession && resumeSession.questionIds?.length > 0) {
      const restoredQs = restoreQuestionsByIds(resumeSession.questionIds);
      if (restoredQs.length > 0) {
        const restoredAnswers: Record<string, UserAnswerRecord> = {};
        const revealRestored = (isArchiveMode || isCategoryMode) && isPractice;
        restoredQs.forEach((q, i) => {
          const sel = resumeSession.userAnswers?.[i];
          if (typeof sel === "number" && sel >= 0) {
            restoredAnswers[q.id] = {
              sel,
              revealed: revealRestored,
              subCat: q.subCat,
              isCorrect: revealRestored ? sel === q.correct : false,
              answeredAt: resumeSession.savedAt || new Date().toISOString()
            };
          }
        });
        const maxIdx = restoredQs.length - 1;
        const safeIdx = Math.min(maxIdx, Math.max(0, resumeSession.currentIndex || 0));
        const maxElapsed = Math.max(0, durationSec - 1);
        const safeElapsed = isUntimed ? Math.max(0, resumeSession.elapsedSeconds || 0) : Math.min(maxElapsed, Math.max(0, resumeSession.elapsedSeconds || 0));

        if (!cancelled) {
          setQuestions(restoredQs);
          setAnswers(restoredAnswers);
          setFlagged(new Set(resumeSession.flaggedIds || []));
          setIdx(safeIdx);
          setElapsed(safeElapsed);
          startTimeRef.current = resumeSession.startTime || new Date().toISOString();
          setResumedBanner({
            qNum: safeIdx + 1,
            answered: Object.keys(restoredAnswers).length,
            total: restoredQs.length
          });
          setLoadingQ(false);
        }
        return () => { cancelled = true; };
      }
    }

    loadQuestionsForExam(mode, setInfo)
      .then(qs => { if (!cancelled) setQuestions(qs); })
      .catch(err => {
        console.error("loadQuestionsForExam failed:", err);
        if (!cancelled) setLoadError(true);
      })
      .finally(() => { if (!cancelled) setLoadingQ(false); });
    return () => { cancelled = true; };
  }, [mode, setInfo, canSaveExit, isArchiveMode, isCategoryMode, isPractice, resumeSession, durationSec, isUntimed]);

  useEffect(() => {
    if (isUntimed || paused || showExitModal || done) return;
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, [isUntimed, paused, showExitModal, done]);

  useEffect(() => {
    if (isUntimed || done) return;
    if (elapsed >= durationSec) {
      setTimedOut(true);
      setDone(true);
    }
  }, [elapsed, durationSec, isUntimed, done]);

  const remaining = Math.max(0, durationSec - elapsed);
  const timerUrgency = isUntimed ? "normal" : remaining <= 300 ? "critical" : remaining <= 900 ? "warn" : "normal";
  const timerColor = timerUrgency === "critical" ? C.red : timerUrgency === "warn" ? "#d97706" : "#111827";

  const toggleFlag = (qid: string) => {
    setFlagged(prev => {
      const n = new Set(prev);
      n.has(qid) ? n.delete(qid) : n.add(qid);
      return n;
    });
  };

  useEffect(() => {
    if (!done || savedAttempt || questions.length === 0) return;
    setSavedAttempt(true);
    const passPct = setInfo?.pct ? (parseInt(setInfo.pct, 10) || 60) : 60;
    const secEval = evaluateSections(setInfo, questions, answers);
    saveExamAttempt({
      userId: session?.user?.id,
      setId: setInfo?.id || mode,
      mode,
      passPct,
      isPassedOverride: secEval ? secEval.allPassed : undefined,
      startTimeIso: startTimeRef.current,
      questions,
      answers,
      flaggedIds: flagged,
      elapsedSec: elapsed,
      isPractice
    });
    if (canSaveExit) {
      clearSavedSimulationSession(session?.user?.id, targetSessionId);
    }
  }, [done, savedAttempt, questions, session, mode, setInfo, answers, flagged, elapsed, isPractice, canSaveExit, targetSessionId]);

  if (done) {
    return (
      <ResultScreen
        answers={answers}
        setInfo={setInfo}
        elapsedSec={elapsed}
        timedOut={timedOut}
        questions={questions}
        onRetry={() => {
          setAnswers({});
          setIdx(0);
          setDone(false);
          setElapsed(0);
          setPaused(false);
          setFlagged(new Set());
          setTimedOut(false);
          setSavedAttempt(false);
          startTimeRef.current = new Date().toISOString();
        }}
        onHome={onBack}
      />
    );
  }

  if (loadingQ) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "50vh", gap: 14 }}>
        <span style={{ width: 34, height: 34, border: `3px solid ${C.border}`, borderTopColor: C.indigo, borderRadius: "50%", display: "inline-block", animation: "spin .7s linear infinite" }} />
        <div style={{ color: C.text2, fontSize: ".88rem" }}>กำลังโหลดข้อสอบจากคลัง...</div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (loadError || questions.length === 0) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "50vh", gap: 14, textAlign: "center", padding: 20 }}>
        <div style={{ fontSize: 32 }}>{loadError ? "⚠️" : "📭"}</div>
        <div style={{ fontWeight: 700, color: C.text }}>
          {loadError ? "โหลดข้อสอบไม่สำเร็จ" : "ยังไม่มีข้อสอบในหมวดนี้"}
        </div>
        <div style={{ fontSize: ".82rem", color: C.text2, maxWidth: 320 }}>
          {loadError ? "ลองใหม่อีกครั้ง หรือติดต่อผู้ดูแลระบบหากยังไม่หาย" : "เลือกหมวดอื่น หรือแจ้งผู้ดูแลระบบให้เพิ่มข้อสอบในหมวดนี้"}
        </div>
        <button type="button" onClick={onBack} style={{ padding: "10px 22px", background: C.indigo, border: "none", borderRadius: 11, color: "#fff", fontWeight: 700, fontSize: ".88rem" }}>← กลับ</button>
      </div>
    );
  }

  const q = questions[idx];
  const ua = answers[q.id] || { sel: null, revealed: false };
  const isFlagged = flagged.has(q.id);

  const select = (i: number) => {
    if (ua.revealed) return;
    setAnswers(prev => ({
      ...prev,
      [q.id]: {
        ...(prev[q.id] || {}),
        sel: i,
        revealed: false,
        subCat: q.subCat,
        isCorrect: false,
        answeredAt: new Date().toISOString()
      }
    }));
  };

  const handleNext = () => {
    if (isPractice && !ua.revealed && ua.sel !== null) {
      setAnswers(prev => ({
        ...prev,
        [q.id]: {
          ...prev[q.id],
          revealed: true,
          isCorrect: prev[q.id].sel === q.correct
        }
      }));
      return;
    }
    if (idx < questions.length - 1) setIdx(i => i + 1);
    else setDone(true);
  };

  const handlePrev = () => { if (idx > 0) setIdx(i => i - 1); };

  const fakeAI = () => {
    setAiLoading(true);
    setTimeout(() => {
      setAiText(p => ({
        ...p,
        [q.id]: `💡 คำอธิบายเชิงวิเคราะห์: ${q.explanation || 'ให้ยึดหลักเกณฑ์และกฎหมายตามประกาศ ก.พ.'} เพื่อความแม่นยำในการทำข้อสอบจริง`
      }));
      setAiLoading(false);
    }, 800);
  };

  const answered = Object.keys(answers).length;
  const nextLabel = (() => {
    if (isPractice && ua.sel !== null && !ua.revealed) return "ตรวจคำตอบ ✅";
    if (idx === questions.length - 1) return "ส่งข้อสอบ 📤";
    return "ถัดไป ▶";
  })();
  const nextDisabled = isPractice && ua.sel === null && !ua.revealed;
  const nextBg = nextDisabled ? "#d1d5db" : (isPractice && ua.sel !== null && !ua.revealed) ? C.teal : C.indigo;

  const choiceStyle = (i: number): React.CSSProperties => {
    const base: React.CSSProperties = {
      display: "flex",
      alignItems: "flex-start",
      gap: 10,
      width: "100%",
      textAlign: "left",
      padding: "12px 16px",
      borderRadius: 11,
      fontFamily: "'Sarabun',sans-serif",
      fontSize: ".91rem",
      lineHeight: 1.6,
      transition: "all .13s",
      cursor: "pointer",
      boxSizing: "border-box"
    };
    if (isPractice && ua.revealed) {
      if (i === q.correct) return { ...base, border: "1.5px solid #16a34a", background: "#f0fdf4", color: "#166534", fontWeight: 700, cursor: "default" };
      if (ua.sel === i) return { ...base, border: "1.5px solid #dc2626", background: "#fef2f2", color: "#991b1b", fontWeight: 700, cursor: "default" };
      return { ...base, border: "1.5px solid #e5e7eb", background: "#f9fafb", opacity: 0.45, cursor: "default" };
    }
    if (ua.sel === i) return { ...base, border: "1.5px solid #4f46e5", background: "#eff6ff", color: "#3730a3", fontWeight: 700 };
    return { ...base, border: "1.5px solid #e5e7eb", background: "#f9fafb", color: C.text };
  };

  const letterStyle = (i: number): React.CSSProperties => {
    const base: React.CSSProperties = {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 24,
      height: 24,
      borderRadius: 6,
      background: "#e5e7eb",
      fontWeight: 700,
      fontSize: ".78rem",
      flexShrink: 0,
      marginTop: 2
    };
    if (isPractice && ua.revealed) {
      if (i === q.correct) return { ...base, background: C.green, color: "#fff" };
      if (ua.sel === i) return { ...base, background: C.red, color: "#fff" };
    }
    if (ua.sel === i) return { ...base, background: C.indigo, color: "#fff" };
    return base;
  };

  const sc = SUBCATS.find(x => x.id === q.subCat);

  return (
    <div style={{ paddingTop: 14 }}>
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14, padding: "11px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, boxShadow: "0 1px 4px rgba(0,0,0,.06)" }}>
        <div>
          <div style={{ fontSize: ".69rem", fontWeight: 700, letterSpacing: "1.1px", textTransform: "uppercase", color: C.text2 }}>
            {isWorkshopMode
              ? (isPractice ? "🛠️ แบบฝึกหัดกำหนดเอง · แสดงเฉลยทันที" : "🛠️ แบบฝึกหัดกำหนดเอง · ไม่แสดงเฉลย")
              : isArchiveMode
                ? (isPractice ? "📚 คลังข้อสอบ · แสดงเฉลย" : "📚 คลังข้อสอบ · ไม่เฉลย")
                : isCategoryMode
                  ? (isPractice ? "🎯 ฝึกตามหมวดวิชา · แสดงเฉลยทันที" : "🎯 ฝึกตามหมวดวิชา · ไม่แสดงเฉลย")
                  : (isPractice ? "✏️ ฝึกพร้อมเฉลยทันที" : "🏟️ จำลองสนามสอบ")}
          </div>
          <div style={{ fontWeight: 800, color: C.text, fontSize: ".9rem", marginTop: 1 }}>
            {setInfo?.name || "แบบฝึกหัด"}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{
            background: isUntimed ? C.teal : timerColor, color: "#fff", borderRadius: 99, padding: "6px 14px",
            fontFamily: "'IBM Plex Mono',monospace", fontSize: ".88rem", fontWeight: 600,
            transition: "background .3s",
            boxShadow: !isUntimed && timerUrgency === "critical" ? "0 0 0 3px rgba(220,38,38,.18)" : "none"
          }}>
            {isUntimed ? (isPractice ? "∞ เฉลยทันที" : "∞ ไม่จำกัดเวลา") : `⏱ ${formatTime(remaining)}`}
          </div>
          {!isUntimed && (
            <button
              type="button"
              onClick={() => setPaused(!paused)}
              style={{ padding: "6px 12px", background: paused ? "#eff6ff" : "#f9fafb", border: `1px solid ${paused ? C.indigo : C.border}`, borderRadius: 8, color: paused ? C.indigo : C.text2, fontSize: ".8rem", fontWeight: 700, cursor: "pointer" }}
            >
              {paused ? "▶ ต่อ" : "⏸ หยุด"}
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleFlag(q.id)}
            style={{ padding: "6px 12px", background: isFlagged ? "#fffbeb" : "#f9fafb", border: `1px solid ${isFlagged ? "#fbbf24" : C.border}`, borderRadius: 8, color: isFlagged ? "#92400e" : C.text2, fontSize: ".8rem", fontWeight: 700, cursor: "pointer" }}
          >
            {isFlagged ? "🚩 ตั้งธงแล้ว" : "🏳️ ตั้งธง"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (canSaveExit && questions.length > 0) {
                setShowExitModal(true);
              } else {
                onBack();
              }
            }}
            style={{ padding: "6px 13px", background: "#f9fafb", border: `1px solid ${C.border}`, borderRadius: 8, color: C.text2, fontSize: ".8rem", cursor: "pointer" }}
          >
            ✕ ออก
          </button>
        </div>
      </div>

      {resumedBanner && (
        <div
          style={{
            marginBottom: 12,
            padding: "9px 14px",
            borderRadius: 12,
            background: "#eff6ff",
            border: "1.5px solid #bfdbfe",
            color: "#1e40af",
            fontSize: ".82rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10
          }}
        >
          <span>
            🔄 กลับมาทำต่อจากข้อที่ {resumedBanner.qNum} / {resumedBanner.total} เรียบร้อยแล้ว (ตอบไว้แล้ว {resumedBanner.answered} ข้อ)
          </span>
          <button
            type="button"
            onClick={() => setResumedBanner(null)}
            style={{ background: "none", border: "none", color: "#1e40af", fontSize: ".9rem", fontWeight: 800, cursor: "pointer", padding: "0 4px" }}
            aria-label="ปิดข้อความแจ้งเตือน"
          >
            ✕
          </button>
        </div>
      )}

      {!isUntimed && timerUrgency !== "normal" && (
        <div
          role="alert"
          style={{
            marginBottom: 12,
            padding: "10px 16px",
            borderRadius: 12,
            fontSize: ".83rem",
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            background: timerUrgency === "critical" ? "#fef2f2" : "#fffbeb",
            border: `1.5px solid ${timerUrgency === "critical" ? "#fca5a5" : "#fde68a"}`,
            color: timerUrgency === "critical" ? "#991b1b" : "#92400e"
          }}
        >
          <span>
            {timerUrgency === "critical"
              ? `🚨 เหลือเวลาน้อยกว่า 5 นาที (${formatTime(remaining)}) — ระบบจะส่งข้อสอบอัตโนมัติเมื่อหมดเวลา!`
              : `⚠️ เหลือเวลาน้อยกว่า 15 นาที (${formatTime(remaining)}) — กรุณาตรวจสอบคำตอบก่อนหมดเวลา`}
          </span>
        </div>
      )}

      {paused && !isUntimed && !showExitModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,.55)", backdropFilter: "blur(2px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999 }}>
          <div style={{ background: "#fff", borderRadius: 20, padding: "32px 40px", textAlign: "center", boxShadow: shLg, maxWidth: 320 }}>
            <div style={{ fontSize: 40, marginBottom: 10 }}>⏸️</div>
            <div style={{ fontWeight: 800, fontSize: "1.05rem", color: C.text, marginBottom: 6 }}>หยุดพักชั่วคราว</div>
            <div style={{ fontSize: ".82rem", color: C.text2, marginBottom: 20 }}>เวลาที่เหลืออยู่คือ {formatTime(remaining)}</div>
            <button
              type="button"
              onClick={() => setPaused(false)}
              style={{ width: "100%", padding: "11px 0", background: C.indigo, border: "none", borderRadius: 11, color: "#fff", fontWeight: 700, fontSize: ".9rem", cursor: "pointer" }}
            >
              ▶ สอบต่อ
            </button>
          </div>
        </div>
      )}

      {showExitModal && canSaveExit && (() => {
        const isAmberExit = isArchiveMode || isCategoryMode;
        const exitAccent = isCategoryMode ? "#b45309" : (isArchiveMode ? "#d97706" : "#1d4ed8");
        const exitHeaderGrad = isCategoryMode
          ? "linear-gradient(135deg,#92400e,#b45309)"
          : isArchiveMode
            ? "linear-gradient(135deg,#92400e,#d97706)"
            : "linear-gradient(135deg,#1e3a8a,#1d4ed8)";
        const exitCardBg = isAmberExit ? "#fffbeb" : "#eff6ff";
        const exitCardBorder = isAmberExit ? "#fde68a" : "#bfdbfe";
        const exitValColor = isCategoryMode ? "#b45309" : (isArchiveMode ? "#b45309" : "#1d4ed8");
        const categoryTitle = SUBCATS.find(c => c.id === setInfo?.subcatId)?.name || setInfo?.name || "ฝึกตามหมวดวิชา";

        const handleSaveAndExit = async () => {
          setSavingExit(true);
          try {
            await saveSimulationSession({
              userId: session?.user?.id,
              setId: isCategoryMode
                ? (setInfo?.id || `cat_${setInfo?.subcatId || "SC_M2"}`)
                : (setInfo?.id || (isArchiveMode ? PAST_EXAM_2565_ID : "START_PART1")),
              mode: isCategoryMode ? "category" : (isArchiveMode ? "archive" : "simulation"),
              sessionId: targetSessionId,
              currentIndex: idx,
              elapsedSeconds: elapsed,
              startTimeIso: startTimeRef.current,
              questions,
              answers,
              flaggedIds: flagged,
              ...((isArchiveMode || isCategoryMode) ? {
                instantReveal: isPractice,
                timeLimitMinutes: setInfo?.time === null ? 0 : (setInfo?.time ?? (isCategoryMode ? 30 : 180))
              } : {})
            });
          } finally {
            setSavingExit(false);
            setShowExitModal(false);
            if (onSavedExit) {
              onSavedExit(idx + 1, questions.length);
            } else {
              onBack();
            }
          }
        };

        return (
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.58)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}
            onClick={() => { if (!savingExit) setShowExitModal(false); }}
          >
            <div
              className="slide-up"
              style={{ background: "#fff", borderRadius: 22, width: "100%", maxWidth: 430, overflow: "hidden", boxShadow: shLg }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ background: exitHeaderGrad, padding: "20px 22px", textAlign: "center" }}>
                <div style={{ fontSize: "2.1rem", marginBottom: 6 }}>{isCategoryMode ? "🎯" : "💾"}</div>
                <div style={{ fontWeight: 900, fontSize: "1.08rem", color: "#fff" }}>
                  {isCategoryMode
                    ? "ออกจากโหมดฝึกตามหมวดวิชา?"
                    : isArchiveMode
                      ? "ออกจากโหมดคลังข้อสอบ?"
                      : "ออกจากโหมดจำลองสนามสอบจริง?"}
                </div>
                <div style={{ fontSize: ".78rem", color: "rgba(255,255,255,.85)", marginTop: 3 }}>
                  {isSimMode
                    ? (isUntimed
                      ? "กรุณายืนยันก่อนออกจากหน้าทำข้อสอบ"
                      : "ระบบหยุดเวลาไว้ชั่วคราว — กดออกเพื่อบันทึกความคืบหน้าอัตโนมัติ")
                    : "ต้องการบันทึกความคืบหน้าไว้ทำต่อภายหลังหรือไม่?"}
                </div>
              </div>

              <div style={{ padding: "18px 20px" }}>
                <div style={{ background: exitCardBg, border: `1.5px solid ${exitCardBorder}`, borderRadius: 12, overflow: "hidden", marginBottom: 12 }}>
                  {[
                    ...(isCategoryMode ? [["🎯 หมวดวิชา", categoryTitle]] : []),
                    ["📍 ข้อที่ทำค้างไว้", `ข้อที่ ${idx + 1} / ${questions.length}`],
                    ["✅ ตอบไปแล้ว", `${answered} / ${questions.length} ข้อ`],
                    ["🚩 ตั้งธงทบทวน", `${flagged.size} ข้อ`],
                    ["⏱️ เวลาที่เหลือ", isUntimed ? "∞ ไม่จำกัดเวลา" : formatTime(remaining)],
                    ...((isArchiveMode || isCategoryMode) ? [["💡 รูปแบบเฉลย", isPractice ? "แสดงเฉลยทันที" : "ไม่เฉลย"]] : [])
                  ].map(([label, val], ri, arr) => (
                    <div
                      key={label}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 13px",
                        borderBottom: ri < arr.length - 1 ? `1px solid ${exitCardBorder}` : "none",
                        gap: 10
                      }}
                    >
                      <span style={{ fontSize: ".8rem", color: "#334155", fontWeight: 600 }}>{label}</span>
                      <span style={{ fontSize: ".85rem", fontWeight: 800, color: exitValColor, fontFamily: "'IBM Plex Mono',monospace", textAlign: "right" }}>{val}</span>
                    </div>
                  ))}
                </div>

                {isSimMode ? (
                  <>
                    <div style={{ background: "#fffbeb", border: "1.5px solid #fde68a", borderRadius: 11, padding: "10px 13px", display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 16 }}>
                      <span style={{ fontSize: ".95rem", flexShrink: 0 }}>⚠️</span>
                      <div style={{ fontSize: ".78rem", color: "#92400e", lineHeight: 1.55 }}>
                        เมื่อกด <strong>"บันทึกและออก"</strong> ระบบจะบันทึกข้อมูลคำตอบ ธง และเวลาที่เหลือไว้ในบัญชีของคุณ เมื่อกลับเข้ามาในโหมดจำลองสนามจริง จะมีปุ่มกลับมาทำต่อที่ <strong>ข้อที่ {idx + 1}</strong> ทันที
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 10 }}>
                      <button
                        type="button"
                        disabled={savingExit}
                        onClick={() => setShowExitModal(false)}
                        style={{ flex: 1, padding: "11px 0", background: "#f1f5f9", border: "1.5px solid #e2e8f0", borderRadius: 11, color: "#374151", fontWeight: 700, fontSize: ".86rem", cursor: savingExit ? "not-allowed" : "pointer" }}
                      >
                        ↩ ทำข้อสอบต่อ
                      </button>
                      <button
                        type="button"
                        disabled={savingExit}
                        onClick={handleSaveAndExit}
                        style={{
                          flex: 1.5,
                          padding: "11px 0",
                          background: savingExit ? "#64748b" : exitAccent,
                          border: "none",
                          borderRadius: 11,
                          color: "#fff",
                          fontWeight: 800,
                          fontSize: ".88rem",
                          cursor: savingExit ? "wait" : "pointer",
                          boxShadow: "0 4px 14px rgba(29,78,216,.35)"
                        }}
                      >
                        {savingExit ? "กำลังบันทึก..." : "💾 บันทึกและออก"}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ background: "#fffbeb", border: "1.5px solid #fde68a", borderRadius: 11, padding: "10px 13px", display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 16 }}>
                      <span style={{ fontSize: ".95rem", flexShrink: 0 }}>💡</span>
                      <div style={{ fontSize: ".78rem", color: "#92400e", lineHeight: 1.55 }}>
                        กด <strong>"บันทึก"</strong> เพื่อเก็บคำตอบ ธงทบทวน รูปแบบการแสดงเฉลย และเวลาที่เหลือไว้ทำต่อภายหลัง หรือกด <strong>"ไม่ต้อง"</strong> เพื่อกลับหน้าหลักทันทีโดยไม่บันทึก
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 10 }}>
                      <button
                        type="button"
                        disabled={savingExit}
                        onClick={() => {
                          setShowExitModal(false);
                          onBack();
                        }}
                        style={{ flex: 1, padding: "11px 0", background: "#f1f5f9", border: "1.5px solid #cbd5e1", borderRadius: 11, color: "#334155", fontWeight: 700, fontSize: ".88rem", cursor: savingExit ? "not-allowed" : "pointer" }}
                      >
                        ไม่ต้อง
                      </button>
                      <button
                        type="button"
                        disabled={savingExit}
                        onClick={handleSaveAndExit}
                        style={{
                          flex: 1.4,
                          padding: "11px 0",
                          background: savingExit ? "#64748b" : exitAccent,
                          border: "none",
                          borderRadius: 11,
                          color: "#fff",
                          fontWeight: 800,
                          fontSize: ".88rem",
                          cursor: savingExit ? "wait" : "pointer",
                          boxShadow: isCategoryMode
                            ? "0 4px 14px rgba(180,83,9,.35)"
                            : "0 4px 14px rgba(217,119,6,.35)"
                        }}
                      >
                        {savingExit ? "กำลังบันทึก..." : "💾 บันทึก"}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={savingExit}
                      onClick={() => setShowExitModal(false)}
                      style={{
                        width: "100%",
                        marginTop: 10,
                        padding: "7px 0",
                        background: "transparent",
                        border: "none",
                        color: "#64748b",
                        fontWeight: 600,
                        fontSize: ".78rem",
                        cursor: savingExit ? "not-allowed" : "pointer"
                      }}
                    >
                      ↩ กลับไปทำข้อสอบต่อ
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 268px", gap: 14, alignItems: "start" }}>
        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden", boxShadow: sh }}>
          {q.passage && (() => {
            const gKey = q.groupId || (q.passage.trim().length >= 20 ? q.passage.trim().replace(/\s+/g, " ").slice(0, 120) : "");
            const members = gKey
              ? questions
                  .map((item, qi) => ({ item, qi }))
                  .filter(({ item }) => {
                    const ik = item.groupId || ((item.passage || "").trim().length >= 20 ? (item.passage || "").trim().replace(/\s+/g, " ").slice(0, 120) : "");
                    return ik === gKey;
                  })
              : [];
            const posInGroup = members.findIndex(m => m.qi === idx) + 1;
            const isMultiGroup = members.length > 1;
            return (
              <>
                <div style={{ fontSize: ".69rem", fontWeight: 700, letterSpacing: ".8px", color: C.indigo, textTransform: "uppercase", padding: "10px 18px 6px", background: "#eff6ff", borderBottom: "1px solid #dbeafe", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <span>📄 ข้อมูล / ตาราง / เงื่อนไขประกอบโจทย์</span>
                  {isMultiGroup && (
                    <span style={{ fontSize: ".68rem", fontWeight: 800, color: "#92400e", background: "#fef3c7", border: "1px solid #fcd34d", borderRadius: 99, padding: "2px 9px", textTransform: "none", letterSpacing: 0 }}>
                      🔗 กลุ่มคำถามต่อเนื่อง · ข้อ {posInGroup}/{members.length}
                    </span>
                  )}
                </div>
                <div style={{ background: "#f8faff", borderLeft: "4px solid #4f46e5", padding: "14px 18px", maxHeight: 360, overflowY: "auto" }}>
                  <PassageRenderer text={q.passage} />
                </div>
              </>
            );
          })()}

          <div style={{ padding: "18px 20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <div style={{ fontSize: ".69rem", fontWeight: 700, color: C.text3, letterSpacing: ".9px", textTransform: "uppercase" }}>
                ข้อที่ {idx + 1} จาก {questions.length}
              </div>
              {sc && (
                <span style={{ fontSize: ".67rem", background: "#f3f4f6", color: C.text3, borderRadius: 99, padding: "1px 8px", marginLeft: "auto" }}>
                  {sc.icon} {sc.name}
                </span>
              )}
            </div>
            <QuestionStem text={q.text} />
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {q.choices.map((ch, i) => (
                <button type="button" key={i} onClick={() => select(i)} style={choiceStyle(i)}>
                  <span style={letterStyle(i)}>{ALPHA[i]}</span>
                  <span style={{ flex: 1 }}>{ch}</span>
                  {isPractice && ua.revealed && i === q.correct && (
                    <span style={{ flexShrink: 0, fontSize: ".7rem", background: "#dcfce7", color: "#166534", borderRadius: 6, padding: "2px 8px", fontWeight: 700, marginLeft: 4 }}>
                      ✓ เฉลย
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {isPractice && ua.revealed && (
            <div style={{ margin: "0 18px 14px" }}>
              <div style={{ borderRadius: 12, padding: "14px 16px", background: ua.sel === q.correct ? "#f0fdf4" : "#fef2f2", border: `1.5px solid ${ua.sel === q.correct ? "#bbf7d0" : "#fecaca"}` }}>
                <div style={{ fontWeight: 800, fontSize: ".94rem", color: ua.sel === q.correct ? C.green : C.red, marginBottom: 6 }}>
                  {ua.sel === q.correct ? "✅ ถูกต้อง! เยี่ยมมาก 🎉" : `❌ ผิด — เฉลยที่ถูกคือ: ${q.choices[q.correct]}`}
                </div>
                {q.explanation && (
                  <div style={{ fontSize: ".84rem", lineHeight: 1.7, color: "#374151", marginTop: 8, padding: "10px 12px", background: "rgba(0,0,0,.035)", borderRadius: 9, whiteSpace: "pre-line" }}>
                    📖 {q.explanation}
                  </div>
                )}
                {ua.sel !== q.correct && !aiText[q.id] && (
                  <button
                    type="button"
                    onClick={fakeAI}
                    style={{ padding: "6px 13px", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8, color: "#92400e", fontSize: ".78rem", fontWeight: 600, cursor: "pointer", marginTop: 9, fontFamily: "'Sarabun',sans-serif" }}
                  >
                    {aiLoading ? "🤖 AI กำลังคิด..." : "🤖 AI อธิบายเพิ่มเติม"}
                  </button>
                )}
                {aiText[q.id] && (
                  <div style={{ fontSize: ".84rem", lineHeight: 1.7, color: "#1e3a8a", marginTop: 9, padding: "10px 12px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 9 }}>
                    🤖 <strong>AI ติวเตอร์:</strong> {aiText[q.id]}
                  </div>
                )}
              </div>
            </div>
          )}

          <div style={{ padding: "12px 20px", borderTop: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", gap: 8 }}>
            <button
              type="button"
              onClick={handlePrev}
              disabled={idx === 0}
              style={{ padding: "9px 20px", borderRadius: 9, border: "1.5px solid #e5e7eb", background: "#fff", color: C.text, fontFamily: "'Sarabun',sans-serif", fontSize: ".87rem", fontWeight: 600, cursor: idx === 0 ? "not-allowed" : "pointer", opacity: idx === 0 ? 0.38 : 1 }}
            >
              ◀ ย้อนกลับ
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={nextDisabled}
              style={{ padding: "9px 28px", borderRadius: 9, border: "none", background: nextBg, color: "#fff", fontFamily: "'Sarabun',sans-serif", fontSize: ".87rem", fontWeight: 700, cursor: nextDisabled ? "not-allowed" : "pointer", minWidth: 160, transition: "background .15s" }}
            >
              {nextLabel}
            </button>
          </div>
        </div>

        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 16, padding: 14, position: "sticky", top: 74, boxShadow: sh }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ fontSize: ".72rem", fontWeight: 800, color: C.text, letterSpacing: ".4px" }}>
              แผงข้อสอบ ({questions.length} ข้อ)
            </span>
            <span style={{ fontSize: ".7rem", fontWeight: 700, color: C.indigo, fontFamily: "'IBM Plex Mono',monospace" }}>
              {answered}/{questions.length}
            </span>
          </div>

          <div style={{ maxHeight: "52vh", overflowY: "auto", paddingRight: 2, display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
            {(() => {
              const partOf = (item: QuestionItem): { key: string; title: string } => {
                const g = SUBCAT_TO_GPA[item.subCat] || item.subCat;
                if (g === "GPA_ENG") return { key: "P2", title: "ส่วนที่ 2: วิชาภาษาอังกฤษ" };
                if (g === "GPA_LAW") return { key: "P3", title: "ส่วนที่ 3: วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี" };
                return { key: "P1", title: "ส่วนที่ 1: วิชาความสามารถในการคิดวิเคราะห์ และวิชาภาษาไทย" };
              };

              // Build contiguous groups preserving the exam's actual question order
              const groups: { key: string; title: string; indices: number[] }[] = [];
              questions.forEach((item, i) => {
                const p = partOf(item);
                const last = groups[groups.length - 1];
                if (last && last.key === p.key) {
                  last.indices.push(i);
                } else {
                  groups.push({ key: p.key, title: p.title, indices: [i] });
                }
              });

              const showGroupHeaders = groups.length > 1;

              return groups.map((grp, gi) => {
                const grpAnswered = grp.indices.filter(i => answers[questions[i].id]?.sel != null).length;
                const grpHasActive = grp.indices.includes(idx);
                return (
                  <div
                    key={`${grp.key}_${gi}`}
                    style={{
                      background: grpHasActive ? "#f8faff" : "#ffffff",
                      border: `1px solid ${grpHasActive ? "#bfdbfe" : "#e5e7eb"}`,
                      borderRadius: 11,
                      padding: showGroupHeaders ? "8px 8px 9px" : 0
                    }}
                  >
                    {showGroupHeaders && (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7, gap: 6 }}>
                        <span style={{ fontSize: ".69rem", fontWeight: 800, color: grpHasActive ? C.indigo : C.text2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {grp.title} ({grp.indices.length} ข้อ)
                        </span>
                        <span style={{ fontSize: ".65rem", fontWeight: 700, color: grpAnswered === grp.indices.length ? C.green : C.text3, fontFamily: "'IBM Plex Mono',monospace", flexShrink: 0 }}>
                          {grpAnswered}/{grp.indices.length}
                        </span>
                      </div>
                    )}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 5 }}>
                      {grp.indices.map(i => {
                        const ua2 = answers[questions[i].id];
                        const isFlagged2 = flagged.has(questions[i].id);
                        let bg = "#f9fafb", bc = C.border, col = C.text3;
                        if (isPractice && ua2?.revealed) {
                          bg = ua2.sel === questions[i].correct ? C.green : C.red;
                          bc = bg;
                          col = "#fff";
                        } else if (ua2?.sel != null) {
                          bg = "#eff6ff";
                          bc = C.indigo;
                          col = C.indigo;
                        }
                        if (isFlagged2 && !(isPractice && ua2?.revealed)) bc = "#f59e0b";
                        return (
                          <button
                            type="button"
                            key={i}
                            onClick={() => setIdx(i)}
                            style={{
                              position: "relative",
                              height: 30,
                              borderRadius: 7,
                              border: `1.5px solid ${bc}`,
                              background: bg,
                              color: col,
                              fontSize: ".72rem",
                              fontWeight: 700,
                              cursor: "pointer",
                              outline: i === idx ? "2.5px solid #4f46e5" : "none",
                              outlineOffset: 1,
                              fontFamily: "'IBM Plex Mono',monospace"
                            }}
                          >
                            {i + 1}
                            {isFlagged2 && <span style={{ position: "absolute", top: -5, right: -4, fontSize: 9 }}>🚩</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            })()}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5, marginBottom: 10, padding: "8px 10px", background: "#f9fafb", borderRadius: 9 }}>
            {(isPractice ? [
              [C.green, "ถูกต้อง"], [C.red, "ผิด"], ["#eff6ff", "รอตรวจ"], ["#f9fafb", "ยังไม่ตอบ"]
            ] : [
              ["#eff6ff", "เลือกแล้ว"], ["#f9fafb", "ยังไม่ตอบ"]
            ]).map(([col, lbl]) => (
              <div key={lbl as string} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: ".67rem", color: C.text2 }}>
                <div style={{ width: 9, height: 9, borderRadius: 3, background: col as string, border: "1px solid #d1d5db", flexShrink: 0 }} />{lbl}
              </div>
            ))}
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: ".67rem", color: C.text2 }}>
              <div style={{ width: 9, height: 9, borderRadius: 3, background: "#f9fafb", border: "1.5px solid #f59e0b", flexShrink: 0 }} />ตั้งธง
            </div>
          </div>

          <div style={{ textAlign: "center", fontSize: ".76rem", color: C.text2, marginBottom: 10, fontWeight: 600 }}>
            {isPractice ? `ตรวจแล้ว ${Object.values(answers).filter(a => a.revealed).length} / ${questions.length} ข้อ` : `เลือกแล้ว ${answered} / ${questions.length} ข้อ`}
          </div>
          <button
            type="button"
            onClick={() => setDone(true)}
            style={{ width: "100%", padding: 11, background: C.green, border: "none", borderRadius: 10, color: "#fff", fontFamily: "'Sarabun',sans-serif", fontSize: ".87rem", fontWeight: 700, cursor: "pointer" }}
          >
            {isPractice ? "📊 ดูสรุปผล" : "📤 ส่งข้อสอบ"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Confirm Modal ─────────────────────────────────────────────────────
function ConfirmModal({
  info,
  savedSim,
  savedArchive,
  savedCategory,
  onResumeSaved,
  onResumeArchive,
  onResumeCategory,
  onConfirm,
  onCancel
}: {
  info: { mode: string; setInfo: ExamSetSpec | null; label?: string };
  savedSim?: SavedSimulationSession | null;
  savedArchive?: SavedSimulationSession | null;
  savedCategory?: SavedSimulationSession | null;
  onResumeSaved?: () => void;
  onResumeArchive?: () => void;
  onResumeCategory?: () => void;
  onConfirm: (chosenMode: string) => void;
  onCancel: () => void;
}) {
  const { mode, setInfo, label } = info;
  const isWorkshop = mode === "workshop";
  const isArchive = mode === "archive";
  const isCategory = mode === "category";
  const isCustomRevealMode = isWorkshop || isArchive;
  const initialToggle = (isCustomRevealMode || isCategory)
    ? (setInfo?.instantReveal ? "practice" : "simulation")
    : (mode === "practice" ? "practice" : "simulation");
  const [selectedMode, setSelectedMode] = useState<string>(initialToggle);

  useEffect(() => {
    setSelectedMode(
      (info.mode === "workshop" || info.mode === "archive" || info.mode === "category")
        ? (info.setInfo?.instantReveal ? "practice" : "simulation")
        : (info.mode === "practice" ? "practice" : "simulation")
    );
  }, [info]);

  const isSim = selectedMode === "simulation";
  const primaryColor = isWorkshop
    ? (isSim ? "#1e293b" : C.purple)
    : isArchive
      ? (isSim ? "#92400e" : "#d97706")
      : (isSim ? "#1d4ed8" : "#0f766e");
  const primaryBg = isWorkshop
    ? (isSim ? "#f8fafc" : "#f5f3ff")
    : isArchive
      ? "#fffbeb"
      : (isSim ? "#eff6ff" : "#f0fdfa");
  const primaryBorder = isWorkshop
    ? (isSim ? "#cbd5e1" : "#ddd6fe")
    : isArchive
      ? "#fde68a"
      : (isSim ? "#bfdbfe" : "#99f6e4");

  const buildOrderedGroupItems = (keys?: string[]) => {
    const orderKeys = keys?.length ? keys : PAST_EXAM_2565_GROUPS.map(g => g.key);
    return orderKeys
      .map((k, idx) => {
        const g = PAST_EXAM_2565_GROUPS.find(x => x.key === k);
        if (!g) return null;
        return {
          num: String(idx + 1),
          icon: g.icon,
          name: g.label,
          count: g.count,
          highlight: idx === 0
        };
      })
      .filter(Boolean) as { num: string; icon: string; name: string; count: number; highlight?: boolean }[];
  };

  // Part-specific pre-exam metadata (90 + 45 + 45 = 180 min, 50 + 25 + 25 = 100 Q, 100 + 50 + 50 = 200 pts)
  const getPartMeta = () => {
    if (setInfo?.id === PAST_EXAM_2565_ID) {
      const items = PAST_EXAM_2565_GROUPS.map((g, idx) => ({
        num: String(idx + 1),
        icon: g.icon,
        name: `${g.label} (${g.rangeLabel})`,
        count: g.count,
        highlight: idx === 0
      }));
      return {
        title: PAST_EXAM_2565_TITLE,
        q: 100,
        score: 200,
        time: setInfo.time === undefined ? 180 : setInfo.time,
        passScore: 115,
        passPct: "60% / 50% / 60%",
        orderText: "เรียงตามลำดับข้อสอบจริง (ข้อ 1–100)",
        items
      };
    }
    if (setInfo?.orderedGroupKeys && setInfo.orderedGroupKeys.length > 0 && (setInfo.id === "START_PART1" || setInfo.id === "START_PART2" || setInfo.id === "START_PART3" || setInfo.isGPA3 || setInfo.q === 100)) {
      const orderedItems = buildOrderedGroupItems(setInfo.orderedGroupKeys);
      const firstLabel = orderedItems[0]?.name || "อนุกรม";
      return {
        title: setInfo.name || "จำลองสนามสอบจริง (ครบ 3 ส่วน)",
        q: 100,
        score: 200,
        time: 180,
        passScore: 115,
        passPct: "60% / 50% / 60%",
        orderText: `เริ่มข้อแรกด้วย: ${firstLabel} → เรียงตามลำดับที่กำหนดไว้ครบ 100 ข้อ`,
        items: orderedItems
      };
    }
    if (setInfo?.id === "START_PART2") {
      return {
        title: "ส่วนที่ 2: วิชาภาษาอังกฤษ",
        q: 25,
        score: 50,
        time: 45,
        passScore: 25,
        passPct: "50%",
        orderText: "ส่วนที่ 2 → ส่วนที่ 1 → ส่วนที่ 3",
        items: [
          { num: "1", icon: "📰", name: "อ่านจับใจความภาษาอังกฤษ", count: 10, highlight: true },
          { num: "2", icon: "💬", name: "ประโยคสนทนาภาษาอังกฤษ", count: 5 },
          { num: "3", icon: "📚", name: "คำศัพท์และสำนวน", count: 5 },
          { num: "4", icon: "✍️", name: "โครงสร้างประโยค", count: 5 }
        ]
      };
    }
    if (setInfo?.id === "START_PART3") {
      return {
        title: "ส่วนที่ 3: วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี",
        q: 25,
        score: 50,
        time: 45,
        passScore: 30,
        passPct: "60%",
        orderText: "ส่วนที่ 3 → ส่วนที่ 1 → ส่วนที่ 2",
        items: [
          { num: "1", icon: "🏛️", name: "พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน", count: 6, highlight: true },
          { num: "2", icon: "🏢", name: "พ.ร.ฎ.บริหารบ้านเมืองที่ดี", count: 4 },
          { num: "3", icon: "📜", name: "พ.ร.บ.วิธีปฏิบัติราชการทางปกครอง", count: 4 },
          { num: "4", icon: "🛡️", name: "พ.ร.บ.ความรับผิดทางละเมิดฯ", count: 4 },
          { num: "5", icon: "⚖️", name: "พ.ร.บ.มาตรฐานทางจริยธรรม", count: 4 },
          { num: "6", icon: "📕", name: "ประมวลกฎหมายอาญา มาตรา 157", count: 3 }
        ]
      };
    }
    if (setInfo?.id === "START_PART1" || setInfo?.isGPA3 || setInfo?.q === 100) {
      return {
        title: "ส่วนที่ 1: วิชาความสามารถในการคิดวิเคราะห์ และวิชาภาษาไทย",
        q: 50,
        score: 100,
        time: 90,
        passScore: 60,
        passPct: "60%",
        orderText: "ส่วนที่ 1 → ส่วนที่ 2 → ส่วนที่ 3",
        items: [
          { num: "1", icon: "🔢", name: "อนุกรม", count: 5, highlight: true },
          { num: "2", icon: "🔣", name: "เงื่อนไขสัญลักษณ์", count: 10 },
          { num: "3", icon: "📊", name: "ตาราง", count: 5 },
          { num: "4", icon: "📐", name: "คณิตศาสตร์ทั่วไป", count: 5 },
          { num: "5", icon: "📝", name: "วิชาภาษาไทย (ประโยคสนทนาภาษาไทย, เรียงประโยค, บทความสั้นภาษาไทย, บทความยาวภาษาไทย)", count: 25 }
        ]
      };
    }
    return null;
  };

  const partMeta = getPartMeta();
  const displayTitle = partMeta ? partMeta.title : (setInfo?.name || label || "แบบทดสอบ");
  const breakdown = partMeta
    ? partMeta.items
    : (isWorkshop && setInfo?.workshopItems
      ? setInfo.workshopItems.map((wi, idx) => {
          const sc = SUBCATS.find(c => c.id === wi.id);
          return {
            num: String(idx + 1),
            icon: sc?.icon || "📌",
            name: sc?.name || wi.id,
            count: wi.count,
            highlight: idx === 0
          };
        })
      : null);
  const breakdownTotal = partMeta ? partMeta.q : (setInfo?.q || 0);

  const rows = partMeta ? [
    ["📋 จำนวนข้อ", `${partMeta.q} ข้อ`],
    ["🏅 คะแนนเต็ม", `${partMeta.score} คะแนน`],
    ["⏱️ เวลาสอบ", isArchive
      ? (partMeta.time ? `${partMeta.time} นาที` : "∞ ไม่จำกัดเวลา")
      : (isSim ? `${partMeta.time ? `${partMeta.time} นาที` : "∞ ไม่จำกัดเวลา"}` : "∞ ไม่จำกัดเวลา")],
    ["✅ เกณฑ์ผ่าน", `${partMeta.passScore} คะแนน (${partMeta.passPct})`],
    ...(isArchive ? [["💡 การแสดงเฉลย", isSim ? "ไม่เฉลย (สรุปหลังส่ง)" : "แสดงเฉลยทันที"]] : [])
  ] : setInfo ? [
    ["📋 จำนวนข้อ", `${setInfo.q} ข้อ`],
    ["🏅 คะแนนเต็ม", `${setInfo.score} คะแนน`],
    ["⏱️ เวลาสอบ", (isWorkshop || isCategory) ? (setInfo.time ? `${setInfo.time} นาที` : "∞ ไม่จำกัดเวลา") : (isSim ? (setInfo.time ? `${setInfo.time} นาที` : "ไม่จำกัด") : "∞ ไม่จำกัดเวลา")],
    ["✅ เกณฑ์ผ่าน", `${setInfo.pass} คะแนน (${setInfo.pct})`],
    ...((isWorkshop || isCategory) ? [["💡 การแสดงเฉลย", isSim ? "ไม่แสดงเฉลย (สรุปหลังส่ง)" : "แสดงเฉลยทันที"]] : [])
  ] : [];

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 900, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(6px)" }} onClick={onCancel}>
      <div className="slide-up" style={{ background: "#fff", borderRadius: 22, width: "100%", maxWidth: 460, maxHeight: "90vh", display: "flex", flexDirection: "column", boxShadow: shLg, overflow: "hidden" }} onClick={e => e.stopPropagation()}>
        <div style={{ background: `linear-gradient(135deg,${primaryColor},${primaryColor}dd)`, padding: "18px 22px", textAlign: "center", flexShrink: 0 }}>
          <div style={{ fontSize: "2rem", marginBottom: 4 }}>
            {isWorkshop ? (isSim ? "🔒" : "🛠️") : isArchive ? (isSim ? "🔒" : "📚") : (isSim ? "🏟️" : "✏️")}
          </div>
          <div style={{ fontWeight: 900, fontSize: "1.06rem", color: "#fff", marginBottom: 2 }}>
            {displayTitle}
          </div>
          <div style={{ fontSize: ".77rem", color: "rgba(255,255,255,.82)" }}>
            ตรวจสอบข้อมูลและสัดส่วนข้อสอบก่อนเริ่มทำ
          </div>
        </div>

        {/* Mode Selector Toggle */}
        <div style={{ display: "flex", gap: 6, margin: "14px 20px 0", background: "#f1f5f9", padding: 4, borderRadius: 12, flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setSelectedMode("simulation")}
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: 9,
              border: "none",
              background: isSim ? primaryColor : "transparent",
              color: isSim ? "#fff" : "#4b5563",
              fontWeight: isSim ? 800 : 500,
              fontSize: ".81rem",
              cursor: "pointer",
              transition: "all .15s"
            }}
          >
            {isWorkshop ? "🔒 ไม่แสดงเฉลย" : isArchive ? "🔒 ไม่เฉลย" : isCategory ? "🔒 ไม่แสดงเฉลย" : "🏟️ จำลองสนามสอบจริง"}
          </button>
          <button
            type="button"
            onClick={() => setSelectedMode("practice")}
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: 9,
              border: "none",
              background: !isSim ? primaryColor : "transparent",
              color: !isSim ? "#fff" : "#4b5563",
              fontWeight: !isSim ? 800 : 500,
              fontSize: ".81rem",
              cursor: "pointer",
              transition: "all .15s"
            }}
          >
            {isWorkshop ? "✅ แสดงเฉลยทันที" : isArchive ? "✅ แสดงเฉลย" : isCategory ? "✅ แสดงเฉลยทันที" : "✏️ ฝึกพร้อมเฉลยทันที"}
          </button>
        </div>

        <div style={{ overflowY: "auto", flex: 1, padding: "0 20px" }}>
          {isCategory && savedCategory && onResumeCategory && (
            <div style={{ marginTop: 12, background: "#fef3c7", border: "1.5px solid #fcd34d", borderRadius: 12, padding: "11px 13px" }}>
              <div style={{ fontSize: ".79rem", fontWeight: 800, color: "#92400e", marginBottom: 4 }}>
                🎯 พบข้อสอบฝึกตามหมวดวิชาที่ทำค้างไว้
              </div>
              <div style={{ fontSize: ".74rem", color: "#78350f", marginBottom: 9, lineHeight: 1.45 }}>
                หมวด: {(() => {
                  const sid = (savedCategory.setId || "").replace(/^cat_/, "");
                  return SUBCATS.find(c => c.id === sid)?.name || sid;
                })()} ·{" "}
                ข้อที่ {savedCategory.currentIndex + 1} / {savedCategory.questionIds.length} · ตอบไปแล้ว {savedCategory.userAnswers.filter(a => a >= 0).length} ข้อ ·{" "}
                {savedCategory.timeLimitMinutes === 0
                  ? "∞ ไม่จำกัดเวลา"
                  : `เหลือเวลา ${formatTime(Math.max(0, (savedCategory.timeLimitMinutes ?? 30) * 60 - (savedCategory.elapsedSeconds || 0)))}`}
                {typeof savedCategory.instantReveal === "boolean" ? ` · ${savedCategory.instantReveal ? "แสดงเฉลย" : "ไม่เฉลย"}` : ""}
              </div>
              <button
                type="button"
                onClick={onResumeCategory}
                style={{ width: "100%", padding: "9px 0", background: "#b45309", border: "none", borderRadius: 9, color: "#fff", fontWeight: 800, fontSize: ".83rem", cursor: "pointer", fontFamily: "'Sarabun',sans-serif" }}
              >
                ▶ กลับมาทำต่อข้อที่ {savedCategory.currentIndex + 1}
              </button>
            </div>
          )}

          {isArchive && savedArchive && onResumeArchive && (
            <div style={{ marginTop: 12, background: "#fef3c7", border: "1.5px solid #fcd34d", borderRadius: 12, padding: "11px 13px" }}>
              <div style={{ fontSize: ".79rem", fontWeight: 800, color: "#92400e", marginBottom: 4 }}>
                📌 พบข้อสอบคลังข้อสอบที่ทำค้างไว้
              </div>
              <div style={{ fontSize: ".74rem", color: "#78350f", marginBottom: 9, lineHeight: 1.45 }}>
                ข้อที่ {savedArchive.currentIndex + 1} / {savedArchive.questionIds.length} · ตอบไปแล้ว {savedArchive.userAnswers.filter(a => a >= 0).length} ข้อ ·{" "}
                {savedArchive.timeLimitMinutes === 0
                  ? "∞ ไม่จำกัดเวลา"
                  : `เหลือเวลา ${formatTime(Math.max(0, (savedArchive.timeLimitMinutes ?? 180) * 60 - (savedArchive.elapsedSeconds || 0)))}`}
                {typeof savedArchive.instantReveal === "boolean" ? ` · ${savedArchive.instantReveal ? "แสดงเฉลย" : "ไม่เฉลย"}` : ""}
              </div>
              <button
                type="button"
                onClick={onResumeArchive}
                style={{ width: "100%", padding: "9px 0", background: "#d97706", border: "none", borderRadius: 9, color: "#fff", fontWeight: 800, fontSize: ".83rem", cursor: "pointer", fontFamily: "'Sarabun',sans-serif" }}
              >
                ▶ กลับมาทำต่อข้อที่ {savedArchive.currentIndex + 1}
              </button>
            </div>
          )}

          {!isCustomRevealMode && !isCategory && isSim && savedSim && onResumeSaved && (
            <div style={{ marginTop: 12, background: "#fef3c7", border: "1.5px solid #fcd34d", borderRadius: 12, padding: "11px 13px" }}>
              <div style={{ fontSize: ".79rem", fontWeight: 800, color: "#92400e", marginBottom: 4 }}>
                📌 พบข้อสอบจำลองสนามจริงที่ทำค้างไว้
              </div>
              <div style={{ fontSize: ".74rem", color: "#78350f", marginBottom: 9, lineHeight: 1.45 }}>
                ข้อที่ {savedSim.currentIndex + 1} / {savedSim.questionIds.length} · ตอบไปแล้ว {savedSim.userAnswers.filter(a => a >= 0).length} ข้อ · เหลือเวลา {formatTime(Math.max(0, 180 * 60 - (savedSim.elapsedSeconds || 0)))}
              </div>
              <button
                type="button"
                onClick={onResumeSaved}
                style={{ width: "100%", padding: "9px 0", background: "#d97706", border: "none", borderRadius: 9, color: "#fff", fontWeight: 800, fontSize: ".83rem", cursor: "pointer", fontFamily: "'Sarabun',sans-serif" }}
              >
                ▶ กลับไปทำต่อข้อที่ {savedSim.currentIndex + 1}
              </button>
            </div>
          )}

          {/* Key Specs */}
          {rows.length > 0 && (
            <div style={{ marginTop: 12, background: primaryBg, border: `1.5px solid ${primaryBorder}`, borderRadius: 12, overflow: "hidden" }}>
              {rows.map(([k, v], i) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", borderBottom: i < rows.length - 1 ? `1px solid ${primaryBorder}` : "none" }}>
                  <span style={{ fontSize: ".79rem", color: "#4b5563", fontWeight: 500 }}>{k}</span>
                  <span style={{ fontSize: ".83rem", fontWeight: 800, color: primaryColor, fontFamily: "'IBM Plex Mono',monospace" }}>{v}</span>
                </div>
              ))}
            </div>
          )}

          {/* Detailed Subcategory Breakdown */}
          {breakdown && breakdown.length > 0 && (
            <div style={{ marginTop: 12, background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "10px 12px" }}>
              <div style={{ fontSize: ".76rem", fontWeight: 800, color: "#1e293b", marginBottom: 7, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span>📑 สัดส่วนข้อสอบตามหมวดย่อย ({breakdown.length} กลุ่ม)</span>
                <span style={{ fontSize: ".7rem", color: "#64748b", fontWeight: 600 }}>รวม {breakdownTotal} ข้อ</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 175, overflowY: "auto", paddingRight: 3 }}>
                {breakdown.map(b => (
                  <div key={b.num} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: ".75rem", padding: "5px 8px", background: b.highlight ? "#eff6ff" : "#fff", borderRadius: 7, border: `1px solid ${b.highlight ? "#bfdbfe" : "#edf2f7"}` }}>
                    <span style={{ color: "#334155", display: "flex", alignItems: "center", gap: 6 }}>
                      <span>{b.icon}</span>
                      <span style={{ fontWeight: b.highlight ? 800 : 600, color: b.highlight ? "#1d4ed8" : "#1e293b" }}>
                        {b.num}. {b.name}
                      </span>
                    </span>
                    <span style={{ fontWeight: 800, color: b.highlight ? "#1d4ed8" : "#0f172a", fontFamily: "'IBM Plex Mono',monospace", flexShrink: 0 }}>
                      {b.count} ข้อ
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {partMeta && (
            <div style={{ marginTop: 10, background: "#fef3c7", border: "1.5px solid #fde68a", borderRadius: 11, padding: "8px 12px", display: "flex", gap: 8, alignItems: "flex-start" }}>
              <span style={{ fontSize: ".88rem", flexShrink: 0 }}>⚠️</span>
              <div style={{ fontSize: ".73rem", color: "#78350f", lineHeight: 1.55 }}>
                <strong>ลำดับสอบรวมทั้ง 3 ส่วน (100 ข้อ · 200 คะแนน · {partMeta.time ? `${partMeta.time} นาที` : "ไม่จำกัดเวลา"}):</strong><br />
                {partMeta.orderText}<br />
                <strong>เกณฑ์ผ่าน ก.พ. ภาค ก:</strong> ต้องผ่านครบทุกส่วน (ส่วนที่ 1 ≥60% · ส่วนที่ 2 ≥50% · ส่วนที่ 3 ≥60%)
              </div>
            </div>
          )}

          <div style={{ marginTop: 10, marginBottom: 8, background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 10, padding: "8px 12px", display: "flex", gap: 7, alignItems: "center" }}>
            <span style={{ fontSize: ".85rem" }}>💡</span>
            <div style={{ fontSize: ".73rem", color: "#6b7280", lineHeight: 1.45 }}>
              {mode === "category" && setInfo?.preferGrouped
                ? "🔗 สุ่มเป็นชุดกลุ่มคำถามต่อเนื่องจากหมวดที่เลือก ไม่ตัดบทความกลางคัน พร้อมวิเคราะห์จุดอ่อนรายกลุ่มหลังทำเสร็จ"
                : isArchive
                  ? (isSim
                    ? "คลังข้อสอบ (ไม่เฉลย): ทำตามเวลาที่กำหนด ตรวจคำตอบและสรุปผลหลังส่งข้อสอบ"
                    : "คลังข้อสอบ (แสดงเฉลย): ตรวจคำตอบ แสดงเฉลย และคำอธิบายทันทีหลังตอบแต่ละข้อ")
                  : (isSim
                    ? "โหมดจำลองสนามจริง: จับเวลา ตรวจคำตอบและวิเคราะห์ผลหลังส่งข้อสอบ"
                    : "โหมดฝึกพร้อมเฉลย: ตรวจคำตอบ แสดงเฉลย และคำอธิบายทันทีหลังตอบแต่ละข้อ")}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, padding: "14px 20px 18px", borderTop: "1px solid #e5e7eb", flexShrink: 0 }}>
          <button
            type="button"
            onClick={onCancel}
            style={{ flex: 1, padding: "10px 0", background: "#f1f5f9", border: "1.5px solid #e2e8f0", borderRadius: 11, color: "#374151", fontWeight: 600, fontSize: ".86rem", cursor: "pointer", fontFamily: "'Sarabun',sans-serif" }}
          >
            ← ยกเลิก
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selectedMode)}
            style={{ flex: 2, padding: "10px 0", background: primaryColor, border: "none", borderRadius: 11, color: "#fff", fontWeight: 800, fontSize: ".9rem", cursor: "pointer", fontFamily: "'Sarabun',sans-serif", boxShadow: `0 4px 14px ${primaryColor}55` }}
          >
            {isWorkshop
              ? `${isSim ? "🔒" : "✅"} เริ่มแบบฝึกหัด (${isSim ? "ไม่แสดงเฉลย" : "เฉลยทันที"})`
              : isArchive
                ? `${isSim ? "🔒" : "✅"} ${savedArchive ? `เริ่มชุดใหม่ (${isSim ? "ไม่เฉลย" : "แสดงเฉลย"})` : `เริ่มทำข้อสอบ (${isSim ? "ไม่เฉลย" : "แสดงเฉลย"})`}`
                : isCategory
                  ? `${isSim ? "🔒" : "✅"} ${savedCategory ? `เริ่มชุดใหม่ (${isSim ? "ไม่เฉลย" : "แสดงเฉลย"})` : `เริ่มทำข้อสอบ (${isSim ? "ไม่เฉลย" : "แสดงเฉลย"})`}`
                  : `${isSim ? "🏟️" : "✏️"} ${isSim && savedSim ? "เริ่มชุดใหม่ (จำลองจริง)" : `เริ่มทำข้อสอบ (${isSim ? "จำลองจริง" : "เฉลยทันที"})`}`}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────
function Dashboard({ session, onAdmin }: { session: AuthSession; onAdmin: () => void }) {
  const [screen, setScreen] = useState("home");
  const [activeSet, setActiveSet] = useState<ExamSetSpec | null>(null);
  const [activeResume, setActiveResume] = useState<SavedSimulationSession | null>(null);
  const [savedSim, setSavedSim] = useState<SavedSimulationSession | null>(null);
  const [savedArchive, setSavedArchive] = useState<SavedSimulationSession | null>(null);
  const [savedCategory, setSavedCategory] = useState<SavedSimulationSession | null>(null);
  const [confirmDiscardSaved, setConfirmDiscardSaved] = useState(false);
  const [confirmDiscardArchive, setConfirmDiscardArchive] = useState(false);
  const [confirmDiscardCategory, setConfirmDiscardCategory] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [simSet, setSimSet] = useState(PAST_EXAM_2565_ID);
  const [archiveTimePill, setArchiveTimePill] = useState("180");
  const [archiveCustomTime, setArchiveCustomTime] = useState("");
  const [archiveInstantReveal, setArchiveInstantReveal] = useState(true);
  const [simOrder, setSimOrder] = useState<string[]>(() => PAST_EXAM_2565_GROUPS.map(g => g.key));
  const [practSet, setPractSet] = useState("");
  const [catSel, setCatSel] = useState("");
  const [catCount, setCatCount] = useState(20);
  const [catPreferGrouped, setCatPreferGrouped] = useState(true);
  const [confirm, setConfirm] = useState<{ mode: string; setInfo: ExamSetSpec | null; label?: string } | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [homeTopicStats, setHomeTopicStats] = useState<{ name: string; acc: number; total: number; correct: number }[]>([]);
  const [homeStatsLoading, setHomeStatsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!session?.user?.id) { setHomeStatsLoading(false); return; }
    setHomeStatsLoading(true);
    (async () => {
      const [prof, att, saved, savedArch, savedCat] = await Promise.all([
        getUserProfile(session.user.id, session.user.email),
        getUserAttempts(session.user.id),
        getSavedSimulationSession(session.user.id, SAVED_SIM_SESSION_ID),
        getSavedSimulationSession(session.user.id, SAVED_ARCHIVE_SESSION_ID),
        getSavedSimulationSession(session.user.id, SAVED_CATEGORY_SESSION_ID)
      ]);
      if (cancelled) return;
      setProfile(prof);
      setSavedSim(saved);
      setSavedArchive(savedArch);
      setSavedCategory(savedCat);

      const stats = await computeWeaknessStats(session.user.id, att);
      if (cancelled) return;
      setHomeTopicStats(stats);
      setHomeStatsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [session?.user?.id, refreshKey]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 5000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const archiveTime = archiveTimePill === "0"
    ? null
    : archiveTimePill === "custom"
      ? Math.max(1, parseInt(archiveCustomTime, 10) || 180)
      : parseInt(archiveTimePill, 10);

  const moveSimGroup = (index: number, delta: number) => {
    setSimOrder(prev => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handlePractSetChange = (val: string) => {
    setPractSet(val);
    if (val === "START_PART1") {
      setSimOrder(["series", "math", "symbol", "logic_lang", "table", "analogy", "thai", "eng", "law"]);
    } else if (val === "START_PART2") {
      setSimOrder(["eng", "series", "math", "symbol", "logic_lang", "table", "analogy", "thai", "law"]);
    } else if (val === "START_PART3") {
      setSimOrder(["law", "series", "math", "symbol", "logic_lang", "table", "analogy", "thai", "eng"]);
    }
  };

  const resolveSetInfo = (setId?: string, overrideInfo?: ExamSetSpec | null): ExamSetSpec | null => {
    if (overrideInfo && overrideInfo.id === setId) return overrideInfo;
    if (setId === PAST_EXAM_2565_ID) {
      return { ...PAST_EXAM_2565_SET, time: archiveTime, instantReveal: archiveInstantReveal };
    }
    const found = EXAM_SETS.find(s => s.id === setId) || null;
    if (found && (setId === "START_PART1" || setId === "START_PART2" || setId === "START_PART3")) {
      return { ...found, orderedGroupKeys: simOrder };
    }
    return found;
  };

  const requestGo = (mode: string, setId: string, label?: string, overrideInfo?: ExamSetSpec | null) => {
    const info = resolveSetInfo(setId, overrideInfo);
    setConfirm({ mode, setInfo: info, label: label || info?.name });
  };

  const resumeSavedSimulation = () => {
    if (!savedSim) return;
    const info = savedSim.setId === PAST_EXAM_2565_ID
      ? PAST_EXAM_2565_SET
      : (EXAM_SETS.find(s => s.id === savedSim.setId) || EXAM_SETS[0]);
    setActiveSet(info);
    setActiveResume(savedSim);
    setConfirm(null);
    setScreen("exam-simulation");
  };

  const resumeSavedArchive = () => {
    if (!savedArchive) return;
    const restoredTime = savedArchive.timeLimitMinutes === 0
      ? null
      : (typeof savedArchive.timeLimitMinutes === "number" ? savedArchive.timeLimitMinutes : 180);
    const info: ExamSetSpec = {
      ...PAST_EXAM_2565_SET,
      time: restoredTime,
      instantReveal: typeof savedArchive.instantReveal === "boolean" ? savedArchive.instantReveal : archiveInstantReveal
    };
    setActiveSet(info);
    setActiveResume(savedArchive);
    setConfirm(null);
    setScreen("exam-archive");
  };

  const resumeSavedCategory = () => {
    if (!savedCategory) return;
    const restoredTime = savedCategory.timeLimitMinutes === 0
      ? null
      : (typeof savedCategory.timeLimitMinutes === "number" ? savedCategory.timeLimitMinutes : 30);
    const subId = (savedCategory.setId || catSel || "SC_M2").replace(/^cat_/, "");
    const subName = SUBCATS.find(c => c.id === subId)?.name || subId;
    const info: ExamSetSpec = {
      id: "cat_" + subId,
      name: `ฝึกตามหมวด ${subName}`,
      q: savedCategory.questionIds.length,
      score: savedCategory.questionIds.length * 2,
      pass: Math.ceil(savedCategory.questionIds.length * 2 * 0.6),
      pct: "60%",
      time: restoredTime,
      subcatId: subId,
      count: savedCategory.questionIds.length,
      preferGrouped: true,
      instantReveal: typeof savedCategory.instantReveal === "boolean" ? savedCategory.instantReveal : true
    };
    setActiveSet(info);
    setActiveResume(savedCategory);
    setConfirm(null);
    setScreen("exam-category");
  };

  const go = (mode: string, setId?: string, overrideInfo?: ExamSetSpec | null) => {
    const info = resolveSetInfo(setId, overrideInfo);
    setActiveSet(info);
    setActiveResume(null);
    if (mode === "simulation" && savedSim && session?.user?.id) {
      clearSavedSimulationSession(session.user.id, SAVED_SIM_SESSION_ID);
      setSavedSim(null);
    }
    setScreen("exam-" + mode);
    setConfirm(null);
  };

  if (screen.startsWith("exam-")) {
    const mode = screen.replace("exam-", "");
    return (
      <ExamScreen
        mode={mode}
        setInfo={activeSet}
        resumeSession={mode === "simulation" || mode === "archive" || mode === "category" ? activeResume : null}
        session={session}
        onBack={() => {
          setActiveResume(null);
          setScreen("home");
          setRefreshKey(k => k + 1);
        }}
        onSavedExit={(qNum, total) => {
          setActiveResume(null);
          setScreen("home");
          setToastMsg(
            mode === "category"
              ? `✅ บันทึกข้อสอบฝึกตามหมวดที่ทำค้างไว้แล้ว (ข้อที่ ${qNum} / ${total}) กลับเข้ามาทำต่อได้ทุกเมื่อ`
              : mode === "archive"
                ? `✅ บันทึกข้อสอบคลังข้อสอบที่ทำค้างไว้แล้ว (ข้อที่ ${qNum} / ${total}) กลับเข้ามาทำต่อได้ทุกเมื่อ`
                : `✅ บันทึกข้อสอบจำลองที่ทำค้างไว้แล้ว (ข้อที่ ${qNum} / ${total}) กลับเข้ามาทำต่อได้ทุกเมื่อ`
          );
          setRefreshKey(k => k + 1);
        }}
      />
    );
  }

  if (screen === "history") {
    return <HistoryScreen userId={session?.user?.id} onBack={() => setScreen("home")} />;
  }

  const gpa3Set = EXAM_SETS[0];
  const savedAnsweredCount = savedSim ? savedSim.userAnswers.filter(a => a >= 0).length : 0;
  const savedRemainingSec = savedSim ? Math.max(0, 180 * 60 - (savedSim.elapsedSeconds || 0)) : 0;
  const savedSetTitle = savedSim
    ? (savedSim.setId === PAST_EXAM_2565_ID
      ? PAST_EXAM_2565_TITLE
      : (EXAM_SETS.find(s => s.id === savedSim.setId)?.name || "จำลองสนามสอบ ก.พ. ภาค ก"))
    : "";

  return (
    <div style={{ padding: "20px 0 48px" }}>
      {toastMsg && (
        <div
          role="status"
          className="fade-in"
          style={{
            marginBottom: 14,
            padding: "11px 16px",
            borderRadius: 12,
            background: "#f0fdf4",
            border: "1.5px solid #86efac",
            color: "#166534",
            fontSize: ".85rem",
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            boxShadow: "0 2px 8px rgba(22,163,74,.12)"
          }}
        >
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            style={{ background: "none", border: "none", color: "#166534", fontWeight: 800, cursor: "pointer" }}
          >
            ✕
          </button>
        </div>
      )}

      <div style={{ background: "linear-gradient(135deg,#4f46e5 0%,#7c3aed 60%,#6d28d9 100%)", borderRadius: 20, padding: "22px 26px", marginBottom: 18, display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 8px 28px rgba(79,70,229,.26)" }}>
        <div>
          <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#fff", marginBottom: 2 }}>
            สวัสดี, {profile?.display_name || session?.user?.user_metadata?.display_name || session?.user?.email?.split("@")[0] || "ผู้ใช้งาน"} 👋
          </div>
          <div style={{ fontSize: ".79rem", color: "rgba(255,255,255,.7)" }}>เลือก Mode การสอบด้านล่าง</div>
        </div>
        <button
          type="button"
          onClick={() => setScreen("history")}
          style={{ textAlign: "right", background: "none", border: "none", cursor: "pointer", padding: 0 }}
        >
          <div style={{ fontSize: "1.85rem", fontWeight: 900, color: "#fff", fontFamily: "'IBM Plex Mono',monospace", lineHeight: 1 }}>
            {profile?.total_attempts ?? 0}
          </div>
          <div style={{ fontSize: ".71rem", color: "rgba(255,255,255,.75)", marginTop: 2, textDecoration: "underline" }}>
            ครั้งที่สอบแล้ว · ดูสถิติ
          </div>
        </button>
      </div>

      {/* Resume Saved Simulation Banner */}
      {savedSim && (
        <div
          className="fade-in"
          style={{
            background: "#fffbeb",
            border: "2px solid #f59e0b",
            borderRadius: 16,
            padding: "16px 20px",
            marginBottom: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
            flexWrap: "wrap",
            boxShadow: "0 4px 14px rgba(245,158,11,.15)"
          }}
        >
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontWeight: 800, fontSize: ".96rem", color: "#92400e", marginBottom: 3 }}>
              📌 มีข้อสอบโหมดจำลองสนามจริงที่ทำค้างไว้
            </div>
            <div style={{ fontSize: ".79rem", color: "#78350f", lineHeight: 1.5 }}>
              {savedSetTitle}<br />
              <strong>ข้อที่ {savedSim.currentIndex + 1} / {savedSim.questionIds.length}</strong> · ตอบแล้ว {savedAnsweredCount} ข้อ · เหลือเวลา {formatTime(savedRemainingSec)}
              {savedSim.savedAt ? ` · บันทึกล่าสุด ${new Date(savedSim.savedAt).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}` : ""}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {!confirmDiscardSaved ? (
              <>
                <button
                  type="button"
                  onClick={resumeSavedSimulation}
                  style={{
                    padding: "10px 18px",
                    background: "#d97706",
                    border: "none",
                    borderRadius: 10,
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: ".86rem",
                    cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(217,119,6,.35)"
                  }}
                >
                  ▶ กลับไปทำต่อข้อที่ {savedSim.currentIndex + 1}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscardSaved(true)}
                  style={{
                    padding: "10px 13px",
                    background: "#fff",
                    border: "1px solid #fcd34d",
                    borderRadius: 10,
                    color: "#92400e",
                    fontWeight: 700,
                    fontSize: ".8rem",
                    cursor: "pointer"
                  }}
                >
                  ล้างข้อมูลที่ค้าง
                </button>
              </>
            ) : (
              <>
                <span style={{ fontSize: ".76rem", color: "#991b1b", fontWeight: 700 }}>ยืนยันลบข้อที่ทำค้างไว้?</span>
                <button
                  type="button"
                  onClick={async () => {
                    await clearSavedSimulationSession(session?.user?.id);
                    setSavedSim(null);
                    setConfirmDiscardSaved(false);
                  }}
                  style={{ padding: "7px 12px", background: C.red, border: "none", borderRadius: 8, color: "#fff", fontWeight: 700, fontSize: ".78rem", cursor: "pointer" }}
                >
                  ยืนยันลบ
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscardSaved(false)}
                  style={{ padding: "7px 12px", background: "#fff", border: "1px solid #d1d5db", borderRadius: 8, color: "#374151", fontWeight: 600, fontSize: ".78rem", cursor: "pointer" }}
                >
                  ยกเลิก
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Resume Saved Category Banner */}
      {savedCategory && (
        <div
          className="fade-in"
          style={{
            background: "#fffbeb",
            border: "2px solid #b45309",
            borderRadius: 16,
            padding: "16px 20px",
            marginBottom: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
            flexWrap: "wrap",
            boxShadow: "0 4px 14px rgba(180,83,9,.16)"
          }}
        >
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontWeight: 800, fontSize: ".96rem", color: "#92400e", marginBottom: 3 }}>
              🎯 มีข้อสอบฝึกตามหมวดวิชาที่ทำค้างไว้
            </div>
            <div style={{ fontSize: ".79rem", color: "#78350f", lineHeight: 1.5 }}>
              หมวด: {(() => {
                const sid = (savedCategory.setId || "").replace(/^cat_/, "");
                return SUBCATS.find(c => c.id === sid)?.name || sid;
              })()}<br />
              <strong>ข้อที่ {savedCategory.currentIndex + 1} / {savedCategory.questionIds.length}</strong> · ตอบแล้ว {savedCategory.userAnswers.filter(a => a >= 0).length} ข้อ ·{" "}
              {savedCategory.timeLimitMinutes === 0
                ? "∞ ไม่จำกัดเวลา"
                : `เหลือเวลา ${formatTime(Math.max(0, (savedCategory.timeLimitMinutes ?? 30) * 60 - (savedCategory.elapsedSeconds || 0)))}`}
              {typeof savedCategory.instantReveal === "boolean" ? ` · ${savedCategory.instantReveal ? "แสดงเฉลย" : "ไม่เฉลย"}` : ""}
              {savedCategory.savedAt ? ` · บันทึกล่าสุด ${new Date(savedCategory.savedAt).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}` : ""}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {!confirmDiscardCategory ? (
              <>
                <button
                  type="button"
                  onClick={resumeSavedCategory}
                  style={{
                    padding: "10px 18px",
                    background: "#b45309",
                    border: "none",
                    borderRadius: 10,
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: ".86rem",
                    cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(180,83,9,.35)"
                  }}
                >
                  ▶ กลับมาทำต่อข้อที่ {savedCategory.currentIndex + 1}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscardCategory(true)}
                  style={{
                    padding: "10px 13px",
                    background: "#fff",
                    border: "1px solid #fcd34d",
                    borderRadius: 10,
                    color: "#92400e",
                    fontWeight: 700,
                    fontSize: ".8rem",
                    cursor: "pointer"
                  }}
                >
                  ล้างข้อมูลที่ค้าง
                </button>
              </>
            ) : (
              <>
                <span style={{ fontSize: ".76rem", color: "#991b1b", fontWeight: 700 }}>ยืนยันลบข้อที่ทำค้างไว้?</span>
                <button
                  type="button"
                  onClick={async () => {
                    await clearSavedSimulationSession(session?.user?.id, SAVED_CATEGORY_SESSION_ID);
                    setSavedCategory(null);
                    setConfirmDiscardCategory(false);
                  }}
                  style={{ padding: "7px 12px", background: C.red, border: "none", borderRadius: 8, color: "#fff", fontWeight: 700, fontSize: ".78rem", cursor: "pointer" }}
                >
                  ยืนยันลบ
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscardCategory(false)}
                  style={{ padding: "7px 12px", background: "#fff", border: "1px solid #d1d5db", borderRadius: 8, color: "#374151", fontWeight: 600, fontSize: ".78rem", cursor: "pointer" }}
                >
                  ยกเลิก
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Resume Saved Archive Banner */}
      {savedArchive && (
        <div
          className="fade-in"
          style={{
            background: "#fffbeb",
            border: "2px solid #d97706",
            borderRadius: 16,
            padding: "16px 20px",
            marginBottom: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
            flexWrap: "wrap",
            boxShadow: "0 4px 14px rgba(217,119,6,.16)"
          }}
        >
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontWeight: 800, fontSize: ".96rem", color: "#92400e", marginBottom: 3 }}>
              📚 มีข้อสอบคลังข้อสอบที่ทำค้างไว้
            </div>
            <div style={{ fontSize: ".79rem", color: "#78350f", lineHeight: 1.5 }}>
              {PAST_EXAM_2565_TITLE}<br />
              <strong>ข้อที่ {savedArchive.currentIndex + 1} / {savedArchive.questionIds.length}</strong> · ตอบแล้ว {savedArchive.userAnswers.filter(a => a >= 0).length} ข้อ ·{" "}
              {savedArchive.timeLimitMinutes === 0
                ? "∞ ไม่จำกัดเวลา"
                : `เหลือเวลา ${formatTime(Math.max(0, (savedArchive.timeLimitMinutes ?? 180) * 60 - (savedArchive.elapsedSeconds || 0)))}`}
              {typeof savedArchive.instantReveal === "boolean" ? ` · ${savedArchive.instantReveal ? "แสดงเฉลย" : "ไม่เฉลย"}` : ""}
              {savedArchive.savedAt ? ` · บันทึกล่าสุด ${new Date(savedArchive.savedAt).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}` : ""}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {!confirmDiscardArchive ? (
              <>
                <button
                  type="button"
                  onClick={resumeSavedArchive}
                  style={{
                    padding: "10px 18px",
                    background: "#d97706",
                    border: "none",
                    borderRadius: 10,
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: ".86rem",
                    cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(217,119,6,.35)"
                  }}
                >
                  ▶ กลับมาทำต่อข้อที่ {savedArchive.currentIndex + 1}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscardArchive(true)}
                  style={{
                    padding: "10px 13px",
                    background: "#fff",
                    border: "1px solid #fcd34d",
                    borderRadius: 10,
                    color: "#92400e",
                    fontWeight: 700,
                    fontSize: ".8rem",
                    cursor: "pointer"
                  }}
                >
                  ล้างข้อมูลที่ค้าง
                </button>
              </>
            ) : (
              <>
                <span style={{ fontSize: ".76rem", color: "#991b1b", fontWeight: 700 }}>ยืนยันลบข้อที่ทำค้างไว้?</span>
                <button
                  type="button"
                  onClick={async () => {
                    await clearSavedSimulationSession(session?.user?.id, SAVED_ARCHIVE_SESSION_ID);
                    setSavedArchive(null);
                    setConfirmDiscardArchive(false);
                  }}
                  style={{ padding: "7px 12px", background: C.red, border: "none", borderRadius: 8, color: "#fff", fontWeight: 700, fontSize: ".78rem", cursor: "pointer" }}
                >
                  ยืนยันลบ
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscardArchive(false)}
                  style={{ padding: "7px 12px", background: "#fff", border: "1px solid #d1d5db", borderRadius: 8, color: "#374151", fontWeight: 600, fontSize: ".78rem", cursor: "pointer" }}
                >
                  ยกเลิก
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Hero: 100 Questions Full Exam */}
      <div
        style={{
          background: "linear-gradient(135deg,#1e3a5f 0%,#1d4ed8 50%,#1e40af 100%)",
          borderRadius: 18, padding: "20px 24px", marginBottom: 20,
          boxShadow: "0 8px 26px rgba(29,78,216,.28)", cursor: "pointer",
          border: "2px solid rgba(147,197,253,.3)",
          transition: "transform .2s"
        }}
        onClick={() => requestGo("simulation", gpa3Set.id, gpa3Set.name)}
        onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
        onMouseLeave={e => (e.currentTarget.style.transform = "none")}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <div style={{ fontSize: "2.4rem" }}>🏅</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
              <div style={{ fontWeight: 900, fontSize: "1.06rem", color: "#fff" }}>
                แบบทดสอบเสมือนจริง ก.พ. ภาค ก (จำลองสนามสอบจริง 100 ข้อ · 180 นาที)
              </div>
              <span style={{ background: "#f59e0b", color: "#000", fontWeight: 800, fontSize: ".68rem", padding: "2px 8px", borderRadius: 99 }}>
                ⭐ เริ่มด้วย อนุกรม 5 ข้อ
              </span>
            </div>
            <div style={{ fontSize: ".78rem", color: "rgba(255,255,255,.82)", marginBottom: 8, lineHeight: 1.5 }}>
              ดึงข้อสอบ 100 ข้อครบหมวดย่อยมาตรฐาน ก.พ. ระดับ 3 (อนุกรม 5, เงื่อนไขสัญลักษณ์ 10, ตาราง 5, คณิตศาสตร์ทั่วไป 5, วิชาภาษาไทย 25, วิชาภาษาอังกฤษ 25, วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี 25)
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              <Badge t="🔢 1. อนุกรม 5 ข้อ ⭐" color="#3b82f6" />
              <Badge t="🔣 2. เงื่อนไขสัญลักษณ์ 10 ข้อ" color="#2563eb" />
              <Badge t="📝 ภาษาไทย 25 ข้อ" color="#0f766e" />
              <Badge t="🇬🇧 ภาษาอังกฤษ 25 ข้อ" color="#4f46e5" />
              <Badge t="⚖️ ความรู้และลักษณะการเป็นข้าราชการที่ดี 25 ข้อ" color="#7c3aed" />
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); requestGo("simulation", gpa3Set.id, "จำลองสนามจริง ก.พ. ภาค ก (100 ข้อ)"); }}
              style={{ background: "#fff", border: "none", borderRadius: 10, padding: "8px 16px", color: "#1d4ed8", fontWeight: 800, fontSize: ".82rem", cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,.15)" }}
            >
              🏟️ จำลองสอบ (จับเวลา)
            </button>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); requestGo("practice", gpa3Set.id, "ฝึกพร้อมเฉลยทันที ก.พ. ภาค ก (100 ข้อ)"); }}
              style={{ background: "rgba(255,255,255,.2)", backdropFilter: "blur(4px)", border: "1.5px solid rgba(255,255,255,.3)", borderRadius: 10, padding: "7px 16px", color: "#fff", fontWeight: 700, fontSize: ".8rem", cursor: "pointer" }}
            >
              ✏️ ฝึกเฉลยทันที
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <ModeCard
          accent={C.amber}
          topContent={
            <>
              <div style={{ fontSize: "1.8rem", marginBottom: 8 }}>📚</div>
              <div style={{ fontSize: ".97rem", fontWeight: 800, color: C.text }}>คลังข้อสอบ</div>
              <div style={{ fontSize: ".77rem", color: C.text2, marginTop: 3, lineHeight: 1.5 }}>
                ข้อสอบจากปีที่ผ่านมา (มี 1 ชุด · ครบ 3 ส่วน 100 ข้อ พร้อมเฉลย)
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 9 }}>
                <Badge t="📅 ข้อสอบจริง" /><Badge t="📊 สถิติย้อนหลัง" />
              </div>
            </>
          }
        >
          {savedArchive && (
            <button
              type="button"
              onClick={resumeSavedArchive}
              style={{
                width: "100%",
                padding: "9px 12px",
                marginBottom: 4,
                background: "#d97706",
                border: "none",
                borderRadius: 10,
                color: "#fff",
                fontWeight: 800,
                fontSize: ".83rem",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(217,119,6,.3)"
              }}
            >
              ▶ กลับมาทำต่อข้อที่ {savedArchive.currentIndex + 1} / {savedArchive.questionIds.length} (ที่บันทึกไว้)
            </button>
          )}
          <Label t="เลือกชุดข้อสอบ (1 ชุด)" />
          <Sel value={simSet} onChange={setSimSet} placeholder="— เลือกชุดข้อสอบ —" accent={C.amber}>
            <option value={PAST_EXAM_2565_ID}>{PAST_EXAM_2565_TITLE}</option>
          </Sel>

          <div>
            <Label t="เวลาทำข้อสอบ" />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 4 }}>
              {[
                { v: "0", l: "ไม่จำกัด" },
                { v: "60", l: "60 น." },
                { v: "90", l: "90 น." },
                { v: "120", l: "120 น." },
                { v: "180", l: "180 น." },
                { v: "custom", l: "กำหนดเอง" }
              ].map(opt => {
                const active = archiveTimePill === opt.v;
                return (
                  <button
                    key={opt.v}
                    type="button"
                    onClick={() => setArchiveTimePill(opt.v)}
                    style={{
                      padding: "5px 10px",
                      borderRadius: 99,
                      border: `1.5px solid ${active ? C.amber : "#fde68a"}`,
                      background: active ? C.amber : "#fffbeb",
                      color: active ? "#fff" : "#92400e",
                      fontSize: ".73rem",
                      fontWeight: active ? 800 : 600,
                      cursor: "pointer"
                    }}
                  >
                    {opt.l}
                  </button>
                );
              })}
            </div>
            {archiveTimePill === "custom" && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 7 }}>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={archiveCustomTime}
                  onChange={e => setArchiveCustomTime(e.target.value)}
                  placeholder="ระบุนาที เช่น 150"
                  style={{
                    flex: 1,
                    padding: "6px 10px",
                    borderRadius: 8,
                    border: "1.5px solid #fcd34d",
                    fontSize: ".8rem",
                    outline: "none",
                    fontFamily: "'IBM Plex Mono',monospace"
                  }}
                />
                <span style={{ fontSize: ".76rem", color: "#92400e", fontWeight: 700 }}>นาที</span>
              </div>
            )}
          </div>

          <div>
            <Label t="การแสดงเฉลย" />
            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setArchiveInstantReveal(true)}
                style={{
                  flex: 1,
                  padding: "7px 8px",
                  borderRadius: 9,
                  border: `1.5px solid ${archiveInstantReveal ? C.amber : "#fde68a"}`,
                  background: archiveInstantReveal ? "#fef3c7" : "#fff",
                  color: archiveInstantReveal ? "#92400e" : "#6b7280",
                  fontSize: ".76rem",
                  fontWeight: archiveInstantReveal ? 800 : 600,
                  cursor: "pointer"
                }}
              >
                ✅ แสดงเฉลย
              </button>
              <button
                type="button"
                onClick={() => setArchiveInstantReveal(false)}
                style={{
                  flex: 1,
                  padding: "7px 8px",
                  borderRadius: 9,
                  border: `1.5px solid ${!archiveInstantReveal ? "#1e293b" : "#fde68a"}`,
                  background: !archiveInstantReveal ? "#1e293b" : "#fff",
                  color: !archiveInstantReveal ? "#fff" : "#6b7280",
                  fontSize: ".76rem",
                  fontWeight: !archiveInstantReveal ? 800 : 600,
                  cursor: "pointer"
                }}
              >
                🔒 ไม่เฉลย
              </button>
            </div>
          </div>

          <StartBtn
            color={C.amber}
            label="📚 เริ่มทำข้อสอบ"
            onClick={() => simSet && requestGo("archive", simSet, PAST_EXAM_2565_TITLE, { ...PAST_EXAM_2565_SET, time: archiveTime, instantReveal: archiveInstantReveal })}
            disabled={!simSet}
          />
        </ModeCard>

        <ModeCard
          accent={C.teal}
          topContent={
            <>
              <div style={{ fontSize: "1.8rem", marginBottom: 8 }}>🏟️</div>
              <div style={{ fontSize: ".97rem", fontWeight: 800, color: C.text }}>โหมดจำลองสนามสอบจริง</div>
              <div style={{ fontSize: ".77rem", color: C.text2, marginTop: 3, lineHeight: 1.5 }}>
                ครบ 3 ส่วน 100 ข้อ · เวลา 180 นาที ไม่แสดงเฉลยก่อนส่ง
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 9 }}>
                <Badge t="⏱️ 180 นาที" color={C.teal} />
                <Badge t="📋 100 ข้อ" color={C.teal} />
              </div>
            </>
          }
        >
          {savedSim && (
            <button
              type="button"
              onClick={resumeSavedSimulation}
              style={{
                width: "100%",
                padding: "9px 12px",
                marginBottom: 8,
                background: "#d97706",
                border: "none",
                borderRadius: 10,
                color: "#fff",
                fontWeight: 800,
                fontSize: ".83rem",
                cursor: "pointer"
              }}
            >
              ▶ ทำต่อข้อที่ {savedSim.currentIndex + 1} / {savedSim.questionIds.length} (ที่บันทึกไว้)
            </button>
          )}
          <Label t="เลือกวิชาที่เริ่มทำก่อน (ครบ 3 ส่วน · 100 ข้อ · 180 นาที)" />
          <Sel value={practSet} onChange={handlePractSetChange} placeholder="— เลือกวิชาที่เริ่มก่อน —" accent={C.teal}>
            {EXAM_SETS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Sel>

          <div style={{ background: "#f0fdfa", borderRadius: 11, padding: "10px 12px", border: "1.5px solid #99f6e4" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7 }}>
              <span style={{ fontSize: ".74rem", fontWeight: 800, color: "#115e59" }}>
                🔢 จัดลำดับหัวข้อก่อนเข้าสอบ
              </span>
              <button
                type="button"
                onClick={() => setSimOrder(PAST_EXAM_2565_GROUPS.map(g => g.key))}
                style={{ background: "none", border: "none", color: C.teal, fontSize: ".69rem", fontWeight: 700, cursor: "pointer", textDecoration: "underline", padding: 0 }}
              >
                ↺ ค่าเริ่มต้น
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 196, overflowY: "auto", paddingRight: 2 }}>
              {simOrder.map((key, idx) => {
                const grp = PAST_EXAM_2565_GROUPS.find(g => g.key === key);
                if (!grp) return null;
                return (
                  <div
                    key={grp.key}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "5px 8px",
                      borderRadius: 8,
                      background: idx === 0 ? "#ccfbf1" : "#fff",
                      border: `1px solid ${idx === 0 ? C.teal : "#99f6e4"}`
                    }}
                  >
                    <span
                      style={{
                        width: 19,
                        height: 19,
                        borderRadius: "50%",
                        background: idx === 0 ? C.teal : "#5eead4",
                        color: idx === 0 ? "#fff" : "#115e59",
                        fontSize: ".66rem",
                        fontWeight: 800,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0
                      }}
                    >
                      {idx + 1}
                    </span>
                    <span style={{ fontSize: ".82rem", flexShrink: 0 }}>{grp.icon}</span>
                    <span style={{ flex: 1, fontSize: ".75rem", fontWeight: idx === 0 ? 800 : 600, color: "#134e4a", lineHeight: 1.25 }}>
                      {grp.label}
                    </span>
                    <span style={{ fontSize: ".68rem", fontWeight: 700, color: "#0f766e", fontFamily: "'IBM Plex Mono',monospace", flexShrink: 0 }}>
                      {grp.count} ข้อ
                    </span>
                    <div style={{ display: "flex", gap: 2, flexShrink: 0 }}>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSimGroup(idx, -1)}
                        title="เลื่อนขึ้น"
                        style={{ width: 20, height: 20, borderRadius: 5, border: "1px solid #5eead4", background: idx === 0 ? "#f3f4f6" : "#fff", color: idx === 0 ? "#9ca3af" : "#115e59", fontSize: ".62rem", fontWeight: 800, cursor: idx === 0 ? "default" : "pointer", padding: 0 }}
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={idx === simOrder.length - 1}
                        onClick={() => moveSimGroup(idx, 1)}
                        title="เลื่อนลง"
                        style={{ width: 20, height: 20, borderRadius: 5, border: "1px solid #5eead4", background: idx === simOrder.length - 1 ? "#f3f4f6" : "#fff", color: idx === simOrder.length - 1 ? "#9ca3af" : "#115e59", fontSize: ".62rem", fontWeight: 800, cursor: idx === simOrder.length - 1 ? "default" : "pointer", padding: 0 }}
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: ".71rem", color: "#115e59", marginTop: 7, lineHeight: 1.45 }}>
              📋 100 ข้อ · เวลา 180 นาที · เริ่มข้อแรกด้วย:{" "}
              <strong>{PAST_EXAM_2565_GROUPS.find(g => g.key === simOrder[0])?.label || "อนุกรม"}</strong>
            </div>
          </div>

          <StartBtn
            color={C.teal}
            label="🏟️ เริ่มจำลองสนามสอบ"
            onClick={() => {
              const targetId = practSet || "START_PART1";
              const spec = EXAM_SETS.find(s => s.id === targetId);
              if (spec) {
                requestGo("simulation", targetId, spec.name, { ...spec, orderedGroupKeys: simOrder });
              }
            }}
          />
        </ModeCard>

        <WorkshopCard onStart={workshopInfo => {
          setConfirm({ mode: "workshop", setInfo: workshopInfo, label: workshopInfo.name });
        }} />

        <ModeCard
          accent="#b45309"
          topContent={
            <>
              <div style={{ fontSize: "1.8rem", marginBottom: 8 }}>🎯</div>
              <div style={{ fontSize: ".97rem", fontWeight: 800, color: C.text }}>ฝึกตามหมวดวิชา</div>
              <div style={{ fontSize: ".77rem", color: C.text2, marginTop: 3, lineHeight: 1.5 }}>
                สุ่มข้อสอบและกลุ่มคำถามต่อเนื่องจากหมวดที่เลือก พร้อมวิเคราะห์จุดอ่อนรายกลุ่ม
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 9 }}>
                <Badge t="🔗 กลุ่มคำถามต่อเนื่อง" color="#b45309" /><Badge t="📊 วิเคราะห์จุดอ่อน" color="#b45309" />
              </div>
            </>
          }
        >
          {savedCategory && (
            <button
              type="button"
              onClick={resumeSavedCategory}
              style={{
                width: "100%",
                padding: "9px 12px",
                marginBottom: 4,
                background: "#b45309",
                border: "none",
                borderRadius: 10,
                color: "#fff",
                fontWeight: 800,
                fontSize: ".83rem",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(180,83,9,.3)"
              }}
            >
              ▶ กลับมาทำต่อข้อที่ {savedCategory.currentIndex + 1} / {savedCategory.questionIds.length} (ที่บันทึกไว้)
            </button>
          )}
          <Label t="เลือกหมวดวิชา" />
          <Sel value={catSel} onChange={setCatSel} placeholder="กรุณาเลือก" accent="#b45309">
            {SUBCATS.map(c => {
              const s = getCategoryGroupSummary(c.id);
              const tag = s.groupCount > 0 ? ` · 🔗 ${s.groupCount} กลุ่มต่อเนื่อง` : "";
              return <option key={c.id} value={c.id}>{c.name}{tag}</option>;
            })}
          </Sel>

          {catSel && (() => {
            const catStats = getCategoryGroupSummary(catSel);
            return (
              <div style={{ background: "#fffbeb", border: "1.5px solid #fde68a", borderRadius: 11, padding: "9px 11px", fontSize: ".74rem", color: "#92400e", lineHeight: 1.5 }}>
                <div style={{ fontWeight: 800, marginBottom: 3 }}>
                  📦 คลังข้อสอบหมวดนี้: {catStats.totalQuestions} ข้อ
                </div>
                {catStats.groupCount > 0 ? (
                  <div>
                    🔗 พบ <strong>{catStats.groupCount} กลุ่มคำถามต่อเนื่อง</strong> ({catStats.groupedQuestionsCount} ข้อ) · ระบบจะสุ่มเป็นชุดโดยไม่ตัดบทความกลางคัน
                  </div>
                ) : (
                  <div>
                    🔀 หมวดนี้เป็นข้อสอบเดี่ยว ({catStats.soloCount} ข้อ) ระบบจะสุ่มสลับข้อให้ใหม่ทุกรอบ
                  </div>
                )}
              </div>
            );
          })()}

          <div>
            <Label t="จำนวนข้อที่ต้องการฝึก" />
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 4 }}>
              {[10, 15, 20, 30].map(n => {
                const active = catCount === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCatCount(n)}
                    style={{
                      flex: 1,
                      minWidth: 54,
                      padding: "6px 8px",
                      borderRadius: 9,
                      border: `1.5px solid ${active ? "#b45309" : "#fde68a"}`,
                      background: active ? "#b45309" : "#fffbeb",
                      color: active ? "#fff" : "#92400e",
                      fontSize: ".75rem",
                      fontWeight: active ? 800 : 600,
                      cursor: "pointer"
                    }}
                  >
                    {n} ข้อ
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label t="รูปแบบการสุ่ม" />
            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setCatPreferGrouped(true)}
                style={{
                  flex: 1,
                  padding: "7px 8px",
                  borderRadius: 9,
                  border: `1.5px solid ${catPreferGrouped ? "#b45309" : "#fde68a"}`,
                  background: catPreferGrouped ? "#fef3c7" : "#fff",
                  color: catPreferGrouped ? "#92400e" : "#6b7280",
                  fontSize: ".73rem",
                  fontWeight: catPreferGrouped ? 800 : 600,
                  cursor: "pointer"
                }}
              >
                🔗 เน้นกลุ่มต่อเนื่อง
              </button>
              <button
                type="button"
                onClick={() => setCatPreferGrouped(false)}
                style={{
                  flex: 1,
                  padding: "7px 8px",
                  borderRadius: 9,
                  border: `1.5px solid ${!catPreferGrouped ? "#1e293b" : "#fde68a"}`,
                  background: !catPreferGrouped ? "#1e293b" : "#fff",
                  color: !catPreferGrouped ? "#fff" : "#6b7280",
                  fontSize: ".73rem",
                  fontWeight: !catPreferGrouped ? 800 : 600,
                  cursor: "pointer"
                }}
              >
                🔀 สุ่มคละ (คงกลุ่ม)
              </button>
            </div>
          </div>

          <StartBtn
            color="#b45309"
            label="🔀 เริ่มทำข้อสอบ"
            disabled={!catSel}
            onClick={() => {
              if (!catSel) return;
              const subName = SUBCATS.find(c => c.id === catSel)?.name || catSel;
              const mins = Math.max(15, Math.round(catCount * 1.5));
              setConfirm({
                mode: "category",
                setInfo: {
                  id: "cat_" + catSel,
                  name: `ฝึกตามหมวด ${subName}`,
                  q: catCount,
                  score: catCount * 2,
                  pass: Math.ceil(catCount * 2 * 0.6),
                  pct: "60%",
                  time: mins,
                  subcatId: catSel,
                  count: catCount,
                  preferGrouped: catPreferGrouped,
                  instantReveal: true
                },
                label: `ฝึกตามหมวด — ${subName}`
              });
            }}
          />
        </ModeCard>
      </div>

      <WeaknessCard data={homeTopicStats} loading={homeStatsLoading} />

      {confirm && (
        <ConfirmModal
          info={confirm}
          savedSim={savedSim}
          savedArchive={savedArchive}
          savedCategory={savedCategory}
          onResumeSaved={resumeSavedSimulation}
          onResumeArchive={resumeSavedArchive}
          onResumeCategory={resumeSavedCategory}
          onCancel={() => setConfirm(null)}
          onConfirm={(chosenMode) => {
            const targetMode = chosenMode || confirm.mode;
            const { setInfo } = confirm;
            if (confirm.mode === "workshop") {
              setActiveSet(setInfo ? { ...setInfo, instantReveal: chosenMode === "practice" } : null);
              setActiveResume(null);
              setScreen("exam-workshop");
              setConfirm(null);
              return;
            }
            if (confirm.mode === "archive") {
              if (savedArchive && session?.user?.id) {
                clearSavedSimulationSession(session.user.id, SAVED_ARCHIVE_SESSION_ID);
                setSavedArchive(null);
              }
              setActiveSet(setInfo ? { ...setInfo, instantReveal: chosenMode === "practice" } : null);
              setActiveResume(null);
              setScreen("exam-archive");
              setConfirm(null);
              return;
            }
            if (targetMode === "category" || confirm.mode === "category") {
              if (savedCategory && session?.user?.id) {
                clearSavedSimulationSession(session.user.id, SAVED_CATEGORY_SESSION_ID);
                setSavedCategory(null);
              }
              setActiveSet(setInfo ? { ...setInfo, instantReveal: chosenMode === "practice" } : null);
              setActiveResume(null);
              setScreen("exam-category");
              setConfirm(null);
              return;
            }
            go(targetMode, setInfo?.id || simSet, setInfo);
          }}
        />
      )}
    </div>
  );
}

// ── MainApp ───────────────────────────────────────────────────────────
function MainApp({ session, signOut }: { session: AuthSession; signOut: () => void }) {
  const [showAdmin, setShowAdmin] = useState(false);
  const [showChangePw, setShowChangePw] = useState(false);
  const [role, setRole] = useState<string>("user");

  useEffect(() => {
    let cancelled = false;
    getUserProfile(session.user.id, session.user.email).then(p => {
      if (!cancelled) setRole(p.role);
    });
    return () => { cancelled = true; };
  }, [session.user.id, session.user.email]);

  const displayName =
    session.user.user_metadata?.display_name ||
    session.user.user_metadata?.full_name ||
    session.user.user_metadata?.name ||
    session.user.email?.split("@")[0] ||
    "ผู้ใช้งาน";

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Sarabun',sans-serif" }}>
      <style>{FONTS}</style>

      <nav style={{ background: "#fff", borderBottom: "1px solid #e5e7eb", padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 500, boxShadow: "0 1px 4px rgba(0,0,0,.07)" }}>
        <div style={{ fontWeight: 800, color: "#111827", fontSize: "1.04rem", letterSpacing: "-.3px", display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 8, height: 8, background: "#4f46e5", borderRadius: "50%", display: "inline-block" }} />
          เตรียมสอบ ก.พ.
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ color: "#6b7280", fontSize: ".84rem" }}>👤 {displayName}</span>
          {(role === "admin" || session.user.email === "kunklangdon@gmail.com") && (
            <button
              type="button"
              onClick={() => setShowAdmin(true)}
              style={{ padding: "5px 12px", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8, color: "#92400e", fontSize: ".79rem", fontWeight: 700, cursor: "pointer" }}
            >
              ⚙️ Admin
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowChangePw(true)}
            style={{ padding: "5px 12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 8, color: "#374151", fontSize: ".79rem", cursor: "pointer" }}
          >
            🔑 เปลี่ยนรหัสผ่าน
          </button>
          <button
            type="button"
            onClick={signOut}
            style={{ padding: "5px 12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 8, color: "#374151", fontSize: ".79rem", cursor: "pointer" }}
          >
            ออกจากระบบ
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 16px" }}>
        <Dashboard session={session} onAdmin={() => setShowAdmin(true)} />
      </div>

      {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}

      {showChangePw && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,.55)", backdropFilter: "blur(2px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: 20 }}>
          <div style={{ background: "#fff", borderRadius: 20, padding: "28px 26px", width: "100%", maxWidth: 380, boxShadow: shLg }}>
            <div style={{ fontWeight: 800, fontSize: "1.02rem", color: C.text, marginBottom: 18, textAlign: "center" }}>เปลี่ยนรหัสผ่าน</div>
            <ChangePasswordScreen
              userEmail={session.user.email}
              onCancel={() => setShowChangePw(false)}
              onDone={() => setShowChangePw(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMsg: error?.message || "เกิดข้อผิดพลาดที่ไม่คาดคิด" };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("AppErrorBoundary caught error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: "'Sarabun',sans-serif" }}>
          <div style={{ background: "#fff", borderRadius: 20, padding: "28px 26px", maxWidth: 460, width: "100%", textAlign: "center", boxShadow: shLg, border: `1px solid ${C.border}` }}>
            <div style={{ fontSize: "2.2rem", marginBottom: 10 }}>⚠️</div>
            <div style={{ fontWeight: 800, fontSize: "1.05rem", color: C.text, marginBottom: 8 }}>
              พบข้อผิดพลาดในการเชื่อมต่อระบบ
            </div>
            <div style={{ fontSize: ".8rem", color: C.text2, marginBottom: 16, wordBreak: "break-word", background: "#f9fafb", padding: 10, borderRadius: 10, border: `1px solid ${C.border}` }}>
              {this.state.errorMsg}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{ padding: "10px 22px", background: C.indigo, color: "#fff", border: "none", borderRadius: 10, fontWeight: 700, fontSize: ".86rem", cursor: "pointer" }}
            >
              รีโหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AuthFlow renderApp={({ session, signOut }) => <MainApp session={session} signOut={signOut} />} />
    </AppErrorBoundary>
  );
}

// Mount application
const container = document.getElementById("app");
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
