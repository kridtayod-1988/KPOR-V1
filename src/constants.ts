import { SubCategory, ExamSetSpec } from './types';

export const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
*{box-sizing:border-box;margin:0;}button{cursor:pointer;font-family:'Sarabun',sans-serif;}
@keyframes slideUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes barGrow{from{width:0}to{width:var(--w)}}
@keyframes ringDraw{from{stroke-dashoffset:314}to{stroke-dashoffset:var(--off)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.55}}
.slide-up{animation:slideUp .35s ease both}
.fade-in{animation:fadeIn .25s ease both}
`;

export const SUBCATS: SubCategory[] = [
  { id: "SC_M2", g: "🧮 วิชาความสามารถในการคิดวิเคราะห์", name: "อนุกรม", icon: "🔢" },
  { id: "SC_M3", g: "🧮 วิชาความสามารถในการคิดวิเคราะห์", name: "คณิตศาสตร์ทั่วไป", icon: "📐" },
  { id: "SC_M1", g: "🧮 วิชาความสามารถในการคิดวิเคราะห์", name: "โอเปอเรต", icon: "✖️" },
  { id: "SC_M5", g: "🧮 วิชาความสามารถในการคิดวิเคราะห์", name: "ตาราง", icon: "📊" },
  { id: "SC_T3", g: "🧮 วิชาความสามารถในการคิดวิเคราะห์", name: "อุปมาอุปไมย", icon: "🔄" },
  { id: "SC_R1", g: "🧮 วิชาความสามารถในการคิดวิเคราะห์", name: "เงื่อนไขสัญลักษณ์", icon: "🔣" },
  { id: "SC_R2", g: "🧮 วิชาความสามารถในการคิดวิเคราะห์", name: "เงื่อนไขภาษา", icon: "🧩" },
  { id: "SC_T1", g: "📝 วิชาภาษาไทย", name: "ประโยคสนทนาภาษาไทย", icon: "💬" },
  { id: "SC_T4", g: "📝 วิชาภาษาไทย", name: "เรียงประโยค", icon: "🔡" },
  { id: "SC_T2_S", g: "📝 วิชาภาษาไทย", name: "บทความสั้นภาษาไทย", icon: "📄" },
  { id: "SC_T2_L", g: "📝 วิชาภาษาไทย", name: "บทความยาวภาษาไทย", icon: "📑" },
  { id: "SC_E1", g: "🇬🇧 วิชาภาษาอังกฤษ", name: "ประโยคสนทนาภาษาอังกฤษ", icon: "💬" },
  { id: "SC_E2", g: "🇬🇧 วิชาภาษาอังกฤษ", name: "คำศัพท์และสำนวน", icon: "📚" },
  { id: "SC_E3", g: "🇬🇧 วิชาภาษาอังกฤษ", name: "โครงสร้างประโยค", icon: "✍️" },
  { id: "SC_E4", g: "🇬🇧 วิชาภาษาอังกฤษ", name: "อ่านจับใจความภาษาอังกฤษ", icon: "📰" },
  { id: "SC_L3", g: "⚖️ วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี", name: "พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน", icon: "🏛️" },
  { id: "SC_L4", g: "⚖️ วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี", name: "พ.ร.ฎ.บริหารบ้านเมืองที่ดี", icon: "🏢" },
  { id: "SC_L8", g: "⚖️ วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี", name: "พ.ร.บ.วิธีปฏิบัติราชการทางปกครอง", icon: "📜" },
  { id: "SC_L6", g: "⚖️ วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี", name: "พ.ร.บ.ความรับผิดทางละเมิดฯ", icon: "🛡️" },
  { id: "SC_L5", g: "⚖️ วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี", name: "พ.ร.บ.มาตรฐานทางจริยธรรม", icon: "⚖️" },
  { id: "SC_L7", g: "⚖️ วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี", name: "ประมวลกฎหมายอาญา มาตรา 157", icon: "📕" }
];

export const OFFICIAL_SECTIONS = [
  {
    label: "ส่วนที่ 1: วิชาความสามารถในการคิดวิเคราะห์ และวิชาภาษาไทย",
    ids: ["GPA_MATH", "GPA_THAI", "SC_M1", "SC_M2", "SC_M3", "SC_M4", "SC_M5", "SC_R1", "SC_R2", "SC_R3", "SC_T1", "SC_T2", "SC_T2_S", "SC_T2_L", "SC_T3", "SC_T4"],
    q: 50,
    maxScore: 100,
    passScore: 60,
    icon: "🧮📝",
    desc: "เกณฑ์ผ่านอย่างน้อย 60% (≥30/50 ข้อ · ≥60/100 คะแนน)",
    failMsg: "แนะนำ: ทบทวนอนุกรม คณิตศาสตร์ทั่วไป โอเปอเรต ตาราง อุปมาอุปไมย เงื่อนไขสัญลักษณ์ เงื่อนไขภาษา และภาษาไทย"
  },
  {
    label: "ส่วนที่ 2: วิชาภาษาอังกฤษ",
    ids: ["GPA_ENG", "SC_E1", "SC_E2", "SC_E3", "SC_E4"],
    q: 25,
    maxScore: 50,
    passScore: 25,
    icon: "🇬🇧",
    desc: "เกณฑ์ผ่านอย่างน้อย 50% (≥13/25 ข้อ · ≥25/50 คะแนน)",
    failMsg: "แนะนำ: เน้นประโยคสนทนาภาษาอังกฤษ คำศัพท์และสำนวน โครงสร้างประโยค และอ่านจับใจความภาษาอังกฤษ ให้ผ่าน 50%"
  },
  {
    label: "ส่วนที่ 3: วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี",
    ids: ["GPA_LAW", "SC_L1", "SC_L2", "SC_L3", "SC_L4", "SC_L5", "SC_L6", "SC_L7", "SC_L8"],
    q: 25,
    maxScore: 50,
    passScore: 30,
    icon: "⚖️",
    desc: "เกณฑ์ผ่านอย่างน้อย 60% (≥15/25 ข้อ · ≥30/50 คะแนน)",
    failMsg: "แนะนำ: ทบทวน พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน พ.ร.ฎ.บริหารบ้านเมืองที่ดี พ.ร.บ.วิธีปฏิบัติราชการทางปกครอง พ.ร.บ.ความรับผิดทางละเมิดฯ พ.ร.บ.มาตรฐานทางจริยธรรม และประมวลกฎหมายอาญา มาตรา 157"
  }
];

export const EXAM_SETS: ExamSetSpec[] = [
  {
    id: "START_PART1",
    name: "ส่วนที่ 1: วิชาความสามารถในการคิดวิเคราะห์ และวิชาภาษาไทย (เริ่มทำก่อน · 50 ข้อ · เกณฑ์ 60%)",
    q: 100, score: 200, pass: 115, pct: "60% / 50% / 60%", time: 180,
    isGPA3: true,
    sections: OFFICIAL_SECTIONS
  },
  {
    id: "START_PART2",
    name: "ส่วนที่ 2: วิชาภาษาอังกฤษ (เริ่มทำก่อน · 25 ข้อ · เกณฑ์ 50%)",
    q: 100, score: 200, pass: 115, pct: "60% / 50% / 60%", time: 180,
    isGPA3: true,
    sections: OFFICIAL_SECTIONS
  },
  {
    id: "START_PART3",
    name: "ส่วนที่ 3: วิชาความรู้และลักษณะการเป็นข้าราชการที่ดี (เริ่มทำก่อน · 25 ข้อ · เกณฑ์ 60%)",
    q: 100, score: 200, pass: 115, pct: "60% / 50% / 60%", time: 180,
    isGPA3: true,
    sections: OFFICIAL_SECTIONS
  }
];

export const C = {
  bg: "#f0f2f8",
  surface: "#ffffff",
  border: "#e5e7eb",
  border2: "#d1d5db",
  text: "#111827",
  text2: "#6b7280",
  text3: "#9ca3af",
  indigo: "#4f46e5",
  indigo2: "#4338ca",
  teal: "#0f766e",
  purple: "#6d28d9",
  amber: "#b45309",
  green: "#16a34a",
  red: "#dc2626",
  blue: "#1d4ed8"
};

export const sh = "0 4px 14px rgba(0,0,0,.07),0 1px 3px rgba(0,0,0,.04)";
export const shLg = "0 12px 32px rgba(0,0,0,.11),0 2px 6px rgba(0,0,0,.05)";
export const ALPHA = ["ก", "ข", "ค", "ง"];

export const MODE_LABEL: Record<string, string> = {
  simulation: "จำลองสนามสอบ",
  practice: "ฝึกพร้อมเฉลย",
  workshop: "แบบฝึกหัดกำหนดเอง",
  category: "ฝึกตามหมวดวิชา"
};
