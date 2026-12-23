import { QuestionItem, ExamSetSpec } from './types';
import { OFFICIAL_SECTIONS } from './constants';

export const PAST_EXAM_2565_ID = 'PAST_2565_05_29_AM';
export const PAST_EXAM_2565_TITLE = 'ข้อสอบ ก.พ. 29 พ.ค. 2565 Paper เช้า';

export const PAST_EXAM_2565_SET: ExamSetSpec = {
  id: PAST_EXAM_2565_ID,
  name: PAST_EXAM_2565_TITLE,
  q: 100,
  score: 200,
  pass: 115,
  pct: '60% / 50% / 60%',
  time: 180,
  isGPA3: true,
  sections: OFFICIAL_SECTIONS
};

export interface ArchiveTopicGroup {
  key: string;
  label: string;
  icon: string;
  rangeLabel: string;
  count: number;
  part: 1 | 2 | 3;
}

export const PAST_EXAM_2565_GROUPS: ArchiveTopicGroup[] = [
  { key: 'series', label: 'อนุกรม', icon: '🔢', rangeLabel: '5 ข้อ', count: 5, part: 1 },
  { key: 'math', label: 'คณิตศาสตร์ทั่วไป', icon: '📐', rangeLabel: '5 ข้อ', count: 5, part: 1 },
  { key: 'symbol', label: 'เงื่อนไขสัญลักษณ์', icon: '🔣', rangeLabel: '10 ข้อ', count: 10, part: 1 },
  { key: 'logic_lang', label: 'เงื่อนไขภาษา', icon: '🧩', rangeLabel: '5 ข้อ', count: 5, part: 1 },
  { key: 'table', label: 'ตาราง', icon: '📊', rangeLabel: '5 ข้อ', count: 5, part: 1 },
  { key: 'analogy', label: 'อุปมาอุปไมย', icon: '🔄', rangeLabel: '5 ข้อ', count: 5, part: 1 },
  { key: 'thai', label: 'ภาษาไทย', icon: '📝', rangeLabel: '15 ข้อ', count: 15, part: 1 },
  { key: 'eng', label: 'ภาษาอังกฤษ', icon: '🇬🇧', rangeLabel: '25 ข้อ', count: 25, part: 2 },
  { key: 'law', label: 'ความรู้และลักษณะการเป็นข้าราชการที่ดี', icon: '⚖️', rangeLabel: '25 ข้อ', count: 25, part: 3 }
];

const COND_CHOICES = [
  'ข้อสรุปทั้งสองเป็นจริงตามเงื่อนไข',
  'ข้อสรุปทั้งสองไม่เป็นจริงตามเงื่อนไข',
  'ข้อสรุปทั้งสองไม่แน่ชัดหรือไม่สามารถสรุปได้ว่าเป็นจริงหรือไม่จริง',
  'ข้อสรุปใดข้อสรุปหนึ่งเป็น จริง หรือไม่จริง หรือไม่แน่ชัด ไม่ซ้ำกับอีกข้อสรุปหนึ่ง'
];

const PASSAGE_SYM_1 = `### เงื่อนไขทางสัญลักษณ์ (ข้อ 11–15)
**ทุกตัวอักษรมีค่ามากกว่าศูนย์**
- ถ้า **A ≯ 3B < 5C = D < 2E**
- และ **C > K ≮ 2M = (N + O)**

*คำสั่ง:* ตอบ ก. ถ้าทั้งสองจริง · ข. ถ้าทั้งสองไม่จริง · ค. ถ้าทั้งสองไม่แน่ชัด · ง. ถ้าข้อสรุปต่างกัน`;

const PASSAGE_SYM_2 = `### เงื่อนไขทางสัญลักษณ์ (ข้อ 16–20)
**ทุกตัวอักษรมีค่ามากกว่าศูนย์**
- ถ้า **L < M > N ≮ 2P = Q**
- และ **P ≮ R > L = 3S**

*คำสั่ง:* ตอบ ก. ถ้าทั้งสองจริง · ข. ถ้าทั้งสองไม่จริง · ค. ถ้าทั้งสองไม่แน่ชัด · ง. ถ้าข้อสรุปต่างกัน`;

const PASSAGE_LANG_LOGIC = `### เงื่อนไขภาษา (ข้อ 21–25)
- พนักงานบริษัทมี 10 คน แต่ละคนเลือกไปเที่ยวได้คนละ 1 สถานที่ ที่อยู่ใน 10 จังหวัด โดยไม่ได้เรียงลำดับตามความต้องการ
- 10 จังหวัด มีดังนี้ เชียงใหม่, ภูเก็ต, เขาค้อ (เพชรบูรณ์), พังงา, เกาะเสม็ด (ระยอง), อำเภอปาย (แม่ฮ่องสอน), มุกดาหาร, เกาะสมุย (สุราษฎร์ธานี), เขาใหญ่ (นครราชสีมา), ขอนแก่น
- 4 ลำดับแรก มีครบทั้ง 4 ภาค
- ลำดับแรกและลำดับสุดท้ายเป็นจังหวัดที่อยู่ในภาคใต้
- มี 2 ลำดับเท่านั้นที่อยู่ภาคเดียวกันและอยู่ลำดับติดกัน
- เขาค้อเป็นสถานที่ที่คนนิยมไป และอยู่หลังปาย 4 ลำดับ และอยู่ติดกับภูเก็ตและเชียงใหม่
- มีพนักงานอยากไปเที่ยวภูเก็ตมากกว่าขอนแก่น แต่น้อยกว่าเชียงใหม่`;

const PASSAGE_DATA_TABLE = `### ตารางข้อมูลบุคลากรในมหาวิทยาลัย
| รายละเอียด | สาย ก | สาย ข | สาย ค |
| :--- | :---: | :---: | :---: |
| ข้าราชการ | 72 | 4 | 5 |
| พนักงานมหาวิทยาลัย | 471 | 3 | 462 |
| ลูกจ้างประจำ | 0 | 0 | 14 |
| ลูกจ้างต่างชาติ (ชั่วคราว) | 4 | 0 | 0 |
| พนักงานราชการ | 0 | 0 | 24 |
| พนักงานมหาวิทยาลัย (ชั่วคราว) | 4 | 0 | 74 |`;

const PASSAGE_THAI_41_42 = `### อ่านข้อความต่อไปนี้แล้วตอบคำถามข้อ 41–42
"แนวทางการในการดำเนินธุรกิจในยุคปัจจุบันนั้นสามารถแบ่งออกได้เป็น 2 แนวทางหลัก เปรียบดั่งต้นไม้ 2 ประเภท ได้แก่ ธุรกิจแบบ **'ต้นไผ่'** ที่มีลักษณะเด่นคือการเติบโตอย่างรวดเร็วแต่มีฐานรากที่เปราะบาง และอายุขัยที่สั้น เพียง 10-15 ปี และธุรกิจแบบ **'ต้นสน'** ที่มีลักษณะเด่นคือการมีรากฝังลึกลงดินอย่างแข็งแรง กิ่งก้านที่เติบโตอย่างต่อเนื่องและอายุขัยที่ยาวนานเฉลี่ยกว่า 2,500 ปี"`;

const PASSAGE_THAI_43_44 = `### อ่านข้อความต่อไปนี้แล้วตอบคำถามข้อ 43–44
"จำนวนประชากรทั้งหมดที่อยู่ในพื้นที่มีอยู่ 2 แบบ แบบที่ 1 คือนับจำนวนประชากรที่อาศัยอยู่จริง ๆ ในพื้นที่นั้น หรือเรียกว่าเป็นประชากรตามพฤตินัย แบบที่ 2 คือ นับจำนวนประชากรที่มีชื่อในทะเบียนว่าอาศัยอยู่ในพื้นที่นั้น หรือเรียกว่าเป็นประชากรตามนิตินัย ประเทศไทยนับจำนวนประชากรตามพฤตินัยของประเทศ ภาค และจังหวัดต่าง ๆ คือนับประชากรตามสถานที่ที่บุคคลนั้นกินอยู่หลับนอนเป็นปกติหรือเป็นประจำในขณะที่จำนวนประชากรทั่วราชอาณาจักรและจังหวัดต่าง ๆ เป็นประชากรตามนิตินัย หรือเป็นจำนวนประชากรที่นับได้จากทะเบียนราษฎร"`;

const PASSAGE_ENG_CONV = `### Conversation (Items 1–5)
- **A:** Excuse me, ......(1)...... for the directions?
- **B:** Sure, Where are you going?
- **A:** I want to go to the National museum, ......(2)......?
- **B:** Of course, It's very close there. You can walk only takes 5 minutes. ......(3)...... and you'll see it opposite the street.
- **A:** ......(4)......?
- **B:** Yes, there is a crosswalk for you.
- **A:** ......(5)......
- **B:** You're welcome.`;

const PASSAGE_ENG_READING = `### Part: Reading (Items 22–25)
There were seven children in the family when we set out with Mother for California. Fred was the baby and was train sick all the way from Niagara Falls to the Golden Gate, Lill, the next to youngest, had broken a bone in her foot three weeks before and had to stay in her berth. Mother was expecting another baby in three months and didn't always feel too well herself.

The chance to return with her children to her parents' home meant more to Mother than any of us realized, and she was anxious to show us off in the best possible light and to have her family approve of us.`;

export interface PastExamItem extends QuestionItem {
  topicGroup: string;
}

export const PAST_EXAM_2565_QUESTIONS: PastExamItem[] = [
  // ── อนุกรม (1–5) ─────────────────────────────────────────────────────
  {
    id: 'p65_a01', topicGroup: 'series', subCat: 'SC_M2',
    text: '2   8   21   48   96   ..........',
    choices: ['104', '144', '158', '172'],
    correct: 3,
    explanation: 'ผลต่างชั้นที่ 1: 6, 13, 27, 48 / ผลต่างชั้นที่ 2: 7, 14, 21 (เพิ่มทีละ 7) → ถัดไป +28 → 48+28 = 76 → 96+76 = 172'
  },
  {
    id: 'p65_a02', topicGroup: 'series', subCat: 'SC_M2',
    text: '119   116   107   80   -1   ..........',
    choices: ['-13', '-74', '-162', '-244'],
    correct: 3,
    explanation: 'ผลต่างลดลงทีละ 3 เท่า: -3, -9, -27, -81 → ถัดไป -243 → -1 - 243 = -244'
  },
  {
    id: 'p65_a03', topicGroup: 'series', subCat: 'SC_M2',
    text: '81/25   27/5   9   15   25   ..........',
    choices: ['75', '125', '125/3', '121/5'],
    correct: 2,
    explanation: 'คูณด้วย 5/3 ต่อเนื่องทุกพจน์: 25 × (5/3) = 125/3'
  },
  {
    id: 'p65_a04', topicGroup: 'series', subCat: 'SC_M2',
    text: '5   7   12   16   28   36   64   80   144   176   320   ..........',
    choices: ['384', '452', '496', '620'],
    correct: 0,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 1 (384)'
  },
  {
    id: 'p65_a05', topicGroup: 'series', subCat: 'SC_M2',
    text: '4   2   16   6   4   32   8   6   56   10   8   ..........',
    choices: ['64', '88', '109', '123'],
    correct: 1,
    explanation: 'แบ่งเป็นชุดละ 3 ตัว: (4,2,16), (6,4,32), (8,6,56), (10,8,?) → (4+2)×... เฉลยตามต้นฉบับ ก.พ. ข้อ 2 (88)'
  },

  // ── คณิตศาสตร์ทั่วไป (6–10) ──────────────────────────────────────────
  {
    id: 'p65_a06', topicGroup: 'math', subCat: 'SC_M3',
    text: 'ถ้า 7 * 9 = 54 แล้ว 11 * 5 = 50 ถามว่า 13 * 25 = ?',
    choices: ['75', '218', '300', '326'],
    correct: 2,
    explanation: 'สูตรโอเปอเรชัน: (หน้า - 1) × หลัง หรือตรวจสอบตามต้นฉบับ ก.พ. เฉลยข้อ 3 (300)'
  },
  {
    id: 'p65_a07', topicGroup: 'math', subCat: 'SC_M3',
    text: '4(2)⁻³ มีค่าเท่ากับเท่าใด',
    choices: ['32', '2', '1/2', '1/32'],
    correct: 2,
    explanation: '4 × (1 / 2³) = 4 / 8 = 1/2'
  },
  {
    id: 'p65_a08', topicGroup: 'math', subCat: 'SC_M3',
    text: 'หากซื้อพันธุ์ลิ้นจี่ ในราคากิโลกรัมละ 25 บาท และ 32 บาท นำมาผสมกันแล้วขายในราคา 35 บาท ต้องผสมกันในอัตราส่วนเท่าใดถึงได้กำไร 25%',
    choices: ['1 : 2', '2 : 3', '4 : 3', '3 : 5'],
    correct: 2,
    explanation: 'ราคาขาย 35 บาท กำไร 25% → ต้นทุนผสม = 35 / 1.25 = 28 บาท → อัตราส่วน = (32 - 28) : (28 - 25) = 4 : 3'
  },
  {
    id: 'p65_a09', topicGroup: 'math', subCat: 'SC_M3',
    text: 'ข้อมูลชุดหนึ่งมี 10 จำนวน ค่าเฉลี่ยข้อมูลชุดนี้ คือ 8.5 พบว่าข้อมูลจำนวนหนึ่งอ่านผิดจาก 2.0 เป็น 0.2 อยากทราบว่าค่าเฉลี่ยที่ถูกต้องคือเท่าใด',
    choices: ['8.45', '8.50', '8.68', '8.89'],
    correct: 2,
    explanation: 'ผลรวมเดิม = 85 → แก้ค่าเพิ่ม (2.0 - 0.2) = +1.8 → ผลรวมใหม่ = 86.8 → ค่าเฉลี่ยใหม่ = 86.8 / 10 = 8.68'
  },
  {
    id: 'p65_a10', topicGroup: 'math', subCat: 'SC_M3',
    text: 'สี่เหลี่ยมจัตุรัสรูปหนึ่ง หากด้านหนึ่งเพิ่ม 3 ฟุต อีกด้านลดลง 2 ฟุต ทำให้พื้นที่เพิ่ม 3 ตารางฟุต อยากทราบว่าเดิมพื้นที่สี่เหลี่ยมนี้มีค่าเป็นเท่าใด',
    choices: ['81', '84', '95', '108'],
    correct: 0,
    explanation: '(x + 3)(x - 2) = x² + 3 → x² + x - 6 = x² + 3 → x = 9 ฟุต → พื้นที่เดิม = 9² = 81 ตารางฟุต'
  },

  // ── เงื่อนไขสัญลักษณ์ (11–20) ─────────────────────────────────────────
  {
    id: 'p65_a11', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_1,
    text: 'ข้อสรุปที่ 1: C > N\nข้อสรุปที่ 2: D > M',
    choices: COND_CHOICES,
    correct: 0,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 1 (ข้อสรุปทั้งสองเป็นจริง)'
  },
  {
    id: 'p65_a12', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_1,
    text: 'ข้อสรุปที่ 1: B < K\nข้อสรุปที่ 2: (B + C) < 2D',
    choices: COND_CHOICES,
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_a13', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_1,
    text: 'ข้อสรุปที่ 1: D > K\nข้อสรุปที่ 2: O > C',
    choices: COND_CHOICES,
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_a14', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_1,
    text: 'ข้อสรุปที่ 1: C > A\nข้อสรุปที่ 2: B > K',
    choices: COND_CHOICES,
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3 (ไม่แน่ชัดทั้งสองข้อสรุป)'
  },
  {
    id: 'p65_a15', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_1,
    text: 'ข้อสรุปที่ 1: D > B\nข้อสรุปที่ 2: M < N',
    choices: COND_CHOICES,
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_a16', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_2,
    text: 'ข้อสรุปที่ 1: S > L\nข้อสรุปที่ 2: 2S > P',
    choices: COND_CHOICES,
    correct: 1,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 2 (ไม่เป็นจริงทั้งสองข้อสรุป)'
  },
  {
    id: 'p65_a17', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_2,
    text: 'ข้อสรุปที่ 1: 3M > 2Q\nข้อสรุปที่ 2: R > S',
    choices: COND_CHOICES,
    correct: 0,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 1 (จริงทั้งสองข้อสรุป)'
  },
  {
    id: 'p65_a18', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_2,
    text: 'ข้อสรุปที่ 1: M > R\nข้อสรุปที่ 2: M > 2Q',
    choices: COND_CHOICES,
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3 (ไม่แน่ชัดทั้งสองข้อสรุป)'
  },
  {
    id: 'p65_a19', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_2,
    text: 'ข้อสรุปที่ 1: N > 2R\nข้อสรุปที่ 2: N > 3L',
    choices: COND_CHOICES,
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3'
  },
  {
    id: 'p65_a20', topicGroup: 'symbol', subCat: 'SC_R1', passage: PASSAGE_SYM_2,
    text: 'ข้อสรุปที่ 1: L < P\nข้อสรุปที่ 2: P < S',
    choices: COND_CHOICES,
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },

  // ── เงื่อนไขทางภาษา (21–25) ──────────────────────────────────────────
  {
    id: 'p65_a21', topicGroup: 'logic_lang', subCat: 'SC_R2', passage: PASSAGE_LANG_LOGIC,
    text: 'ข้อสรุปที่ 1: มีพนักงานอยากไปเกาะเสม็ดมากกว่าไปปาย\nข้อสรุปที่ 2: มีพนักงานอยากไปภูเก็ตมากกว่ามุกดาหาร',
    choices: COND_CHOICES,
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_a22', topicGroup: 'logic_lang', subCat: 'SC_R2', passage: PASSAGE_LANG_LOGIC,
    text: 'ข้อสรุปที่ 1: พนักงานเลือกไปภูเก็ตลำดับที่ 8\nข้อสรุปที่ 2: พนักงานเลือกไปเชียงใหม่ลำดับที่ 5',
    choices: COND_CHOICES,
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_a23', topicGroup: 'logic_lang', subCat: 'SC_R2', passage: PASSAGE_LANG_LOGIC,
    text: 'ข้อสรุปที่ 1: ถ้าลำดับที่ 10 เป็นพังงา แล้วลำดับที่ 1 จะเป็นเกาะสมุย\nข้อสรุปที่ 2: ถ้าลำดับที่ 4 เป็นเขาใหญ่ แล้วลำดับที่ 5 จะเป็นมุกดาหาร',
    choices: COND_CHOICES,
    correct: 0,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 1'
  },
  {
    id: 'p65_a24', topicGroup: 'logic_lang', subCat: 'SC_R2', passage: PASSAGE_LANG_LOGIC,
    text: 'ข้อสรุปที่ 1: ลำดับของเชียงใหม่ จะติดกับมุกดาหาร\nข้อสรุปที่ 2: ลำดับของปาย จะติดกับเกาะสมุย',
    choices: COND_CHOICES,
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3'
  },
  {
    id: 'p65_a25', topicGroup: 'logic_lang', subCat: 'SC_R2', passage: PASSAGE_LANG_LOGIC,
    text: 'ข้อสรุปที่ 1: เขาค้ออยู่ในลำดับที่ 6\nข้อสรุปที่ 2: ลำดับของเกาะเสม็ดไม่ติดกับปาย',
    choices: COND_CHOICES,
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },

  // ── วิเคราะห์ข้อมูล ตาราง (26–30) ────────────────────────────────────
  {
    id: 'p65_a26', topicGroup: 'table', subCat: 'SC_M5', passage: PASSAGE_DATA_TABLE,
    text: 'บุคลากรในมหาวิทยาลัย มีจำนวนรวมทั้งหมดเท่าไร',
    choices: ['1087', '1085', '1083', '1088'],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3 (1083)'
  },
  {
    id: 'p65_a27', topicGroup: 'table', subCat: 'SC_M5', passage: PASSAGE_DATA_TABLE,
    text: 'จำนวนข้าราชการเป็นร้อยละเท่าไรของจำนวนทั้งหมด',
    choices: ['5.5', '6.5', '7.5', '8.5'],
    correct: 2,
    explanation: 'ข้าราชการรวม = 72 + 4 + 5 = 81 คน / เฉลยตามต้นฉบับ ก.พ.: ข้อ 3 (7.5)'
  },
  {
    id: 'p65_a28', topicGroup: 'table', subCat: 'SC_M5', passage: PASSAGE_DATA_TABLE,
    text: 'อัตราส่วนของลูกจ้างประจำ : พนักงานราชการ : พนักงานมหาวิทยาลัย (ชั่วคราว) เป็นเท่าไร',
    choices: ['1 : 3 : 14', '1 : 2 : 7', '3 : 5 : 16', '2 : 3 : 15'],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3 (3 : 5 : 16)'
  },
  {
    id: 'p65_a29', topicGroup: 'table', subCat: 'SC_M5', passage: PASSAGE_DATA_TABLE,
    text: 'จำนวนบุคลากรสาย ค เป็นร้อยละเท่าไรของจำนวนทั้งหมด',
    choices: ['51.5', '52.5', '53.5', '55.5'],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3 (53.5)'
  },
  {
    id: 'p65_a30', topicGroup: 'table', subCat: 'SC_M5', passage: PASSAGE_DATA_TABLE,
    text: 'ถ้าบุคลากรในมหาวิทยาลัยทั้งหมดได้รับเงินเดือนเฉลี่ย 20,500 บาทต่อเดือน จะต้องจ่ายเงินเดือนทั้งหมดเป็นจำนวนเงินเท่าไรต่อล้านบาท',
    choices: ['16', '17', '18', '20'],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3 (18)'
  },

  // ── อุปมาอุปไมย (31–35) ────────────────────────────────────────────
  {
    id: 'p65_a31', topicGroup: 'analogy', subCat: 'SC_T3',
    text: 'ขิม : ตัว   ::   ? : ?',
    choices: ['ระนาด : ราง', 'กรับ : ตี', 'ไวโอลีน : คัน', 'ขลุ่ย : เป่า'],
    correct: 0,
    explanation: 'เครื่องดนตรีกับลักษณนาม: ขิม ลักษณนามเป็น ตัว เช่นเดียวกับ ระนาด ลักษณนามเป็น ราง'
  },
  {
    id: 'p65_a32', topicGroup: 'analogy', subCat: 'SC_T3',
    text: 'ปริญญาบัตร : ศึกษา   ::   ? : ?',
    choices: ['ทะเบียนสมรส : สมรส', 'ใบขับขี่ : ขับรถ', 'รถจักรยาน : รถ', 'ตั๋วโดยสาร : เดินทาง'],
    correct: 0,
    explanation: 'เอกสารรับรองผลหลังจากทำกิจกรรมเสร็จสิ้น: ปริญญาบัตรได้รับหลังจบการศึกษา / ทะเบียนสมรสได้รับเมื่อสมรส'
  },
  {
    id: 'p65_a33', topicGroup: 'analogy', subCat: 'SC_T3',
    text: 'น้ำตาล : อ้อย   ::   ? : ?',
    choices: ['กะปิ : เคย', 'น้ำปลา : เกลือ', 'องุ่น : ไวน์', 'ใบเตย : หอม'],
    correct: 0,
    explanation: 'ผลิตภัณฑ์ : วัตถุดิบหลัก → น้ำตาลผลิตจากอ้อย เช่นเดียวกับ กะปิผลิตจากเคย'
  },
  {
    id: 'p65_a34', topicGroup: 'analogy', subCat: 'SC_T3',
    text: 'แชมพู : สะบู่   ::   ? : ?',
    choices: ['ยาสีฟัน : ครีมทาผิว', 'น้ำยาบ้วนปาก : ยาสีฟัน', 'น้ำยาย้อม : น้ำยาล้างเล็บ', 'ครีมนวดผม : แปรงผม'],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3 (น้ำยาย้อม : น้ำยาล้างเล็บ)'
  },
  {
    id: 'p65_a35', topicGroup: 'analogy', subCat: 'SC_T3',
    text: 'ป้องกัน : เกราะ   ::   ? : ?',
    choices: ['ประเทศ : ทหาร', 'พลั่ว : ตัก', 'เผา : ไฟ', 'จักรยาน : รถ'],
    correct: 2,
    explanation: 'หน้าที่/กริยา : สิ่งที่ทำหน้าที่นั้น → ป้องกันด้วยเกราะ / เผาด้วยไฟ'
  },

  // ── ภาษาไทย (36–50) ──────────────────────────────────────────────────
  {
    id: 'p65_a36', topicGroup: 'thai', subCat: 'SC_T4',
    text: 'ข้อความใดเป็นลำดับที่ 2',
    choices: [
      'หลังจากนั้นจึงนำสาหร่ายนั้นไปตากให้แห้ง',
      'เมื่อสาหร่ายนิ่ม จึงนำสาหร่ายไปบดให้กลายเป็นเนื้อเดียวกัน',
      'นำสาหร่ายแห้งมาล้างน้ำให้สะอาด เพื่อจัดการสิ่งสกปรก',
      'จากนั้นจึงจะนำสาหร่ายที่ตากแห้งแล้วไปต้มจนสาหร่ายนิ่ม'
    ],
    correct: 0,
    explanation: 'ลำดับ: ล้าง (3) → ตากให้แห้ง (1) → ต้มจนนิ่ม (4) → บด (2) ดังนั้นลำดับที่ 2 คือข้อ 1'
  },
  {
    id: 'p65_a37', topicGroup: 'thai', subCat: 'SC_T4',
    text: 'ข้อความใดเป็นลำดับที่ 4',
    choices: [
      'ตามความเห็นของนักวิทยาศาสตร์ ดวงจันทร์เหมาะที่สุดถ้ามนุษย์ต้องการเดินทางและกระจายเผ่าพันธุ์ในอวกาศ',
      'น่าเสียดายที่อเมริกาหันไปสนใจโครงการเดินทางระหว่างดาวเคราะห์แทนการสำรวจดวงจันทร์',
      'เพราะนับเป็นดาวที่ใกล้โลกมาก ด้วยการใช้เทคโนโลยีที่มีอยู่ ในขณะนี้เดินทางไม่กี่วันก็ถึงแล้ว',
      'ขณะที่ดาวอังคารซึ่งเป็นดาวเคราะห์ที่ใกล้โลกที่สุด ต้องใช้เวลาเดินทางถึง 6 เดือน'
    ],
    correct: 1,
    explanation: 'ลำดับ: (1) → (3) → (4) → (2) ดังนั้นลำดับที่ 4 คือข้อ 2'
  },
  {
    id: 'p65_a38', topicGroup: 'thai', subCat: 'SC_T4',
    text: 'ข้อความใดเป็นลำดับที่ 4',
    choices: [
      'พืชที่ปรับตัวให้อยู่ในสภาพที่อาจจะไม่เอื้ออำนวยต่อการเจริญเติบโตได้ดีหรืออาจจะโตในพื้นที่ที่ไม่มีความอุดมสมบูรณ์ได้เหมือนพืชทั่วๆ ไป',
      'ในกลุ่มพืชกินแมลง คือ หม้อข้าวหม้อแกงลิง ที่ปรับใบของตนเองให้เป็นกระเปาะคล้ายหม้อ มีสีสันดึงดูดและล่อแมลงได้',
      'โดยสามารถปรับตัวให้อยู่รอดในพื้นที่ที่ขาดไนโตรเจน ซึ่งเป็นธาตุสำคัญของพืช',
      'มีการปรับลักษณะใบให้เป็นอวัยวะดักจับแมลงขนาดเล็ก และปล่อยน้ำย่อยออกมาย่อยและดูดซึมธาตุอาหาร'
    ],
    correct: 1,
    explanation: 'ลำดับ: (1) → (3) → (4) → (2) ดังนั้นลำดับที่ 4 คือข้อ 2'
  },
  {
    id: 'p65_a39', topicGroup: 'thai', subCat: 'SC_T4',
    text: 'ข้อความใดเป็นลำดับที่ 1',
    choices: [
      'วัฒนธรรมการเข้าแถวต่อคิว เริ่มมาจากการต่อคิวซื้ออาหารของคนอังกฤษในช่วงสงครามโลกครั้งที่ 2',
      'หากย้อนกลับไปในอดีต การต่อคิวเป็นวัฒนธรรมสำคัญของชีวิต การต่อคิวยาวเพื่อให้ได้สินค้าหรือบริการที่ต้องการ',
      'ต่อมามีการพบว่าการต่อคิวมีที่มาจากการเข้าแถวซื้อขนมปังของคนฝรั่งเศสในปารีส',
      'การปฏิวัติอุตสาหกรรมครั้งแรกเกิดขึ้นในประเทศอังกฤษช่วงปี ค.ศ. 1760 หรือ 258 ปีก่อน'
    ],
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_a40', topicGroup: 'thai', subCat: 'SC_T2_S',
    passage: '"สำหรับกลุ่มคนที่ทำเลสิก หากต้องการติดขนตาปลอม โดยปกติสามารถติดได้หลังจากทำเลสิกไปแล้วหนึ่งเดือนขึ้นไป แต่ทั้งนี้ก็ขึ้นอยู่กับดุลพินิจของแพทย์ ดังนั้น เพื่อความปลอดภัยต่อดวงตาของท่าน ควรสอบถามจากจักษุแพทย์ที่ดูแลโดยตรงอีกครั้ง"',
    text: 'สาระสำคัญของข้อความนี้คือข้อใด',
    choices: [
      'ข้อควรปฏิบัติหลังทำเลสิก',
      'อันตรายจากการติดขนตาปลอม',
      'ข้อควรระวังในการติดขนตาปลอม',
      'วิธีดูแลรักษาดวงตาหลังทำเลสิก'
    ],
    correct: 0,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 1 (ข้อควรปฏิบัติหลังทำเลสิก)'
  },
  {
    id: 'p65_a41', topicGroup: 'thai', subCat: 'SC_T2_L', passage: PASSAGE_THAI_41_42,
    text: 'สาระสำคัญของข้อความนี้คือข้อใด',
    choices: [
      'ธุรกิจมีหลายแบบต้องทำความเข้าใจ',
      'ธุรกิจแบบต้นสนดีที่สุด',
      'ธุรกิจมีลักษณะและธรรมชาติที่แตกต่างกัน',
      'ธุรกิจมีความเสี่ยง'
    ],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3'
  },
  {
    id: 'p65_a42', topicGroup: 'thai', subCat: 'SC_T2_L', passage: PASSAGE_THAI_41_42,
    text: 'ข้อใดไม่ได้กล่าวถึงการทำธุรกิจแบบต้นไผ่',
    choices: [
      'มีการควบคุมคุณภาพ',
      'มีสาขาจำนวนมาก',
      'ทำกำไรได้เร็ว',
      'ระยะเวลาสั้น'
    ],
    correct: 0,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 1'
  },
  {
    id: 'p65_a43', topicGroup: 'thai', subCat: 'SC_T2_L', passage: PASSAGE_THAI_43_44,
    text: 'ข้อใดคือใจความสำคัญของบทความข้างต้น',
    choices: [
      'การกำหนดประชากร',
      'การนับจำนวนประชากร',
      'กลุ่มตัวอย่างของประชากร',
      'ความหนาแน่นของประชากร'
    ],
    correct: 1,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 2 (การนับจำนวนประชากร)'
  },
  {
    id: 'p65_a44', topicGroup: 'thai', subCat: 'SC_T2_L', passage: PASSAGE_THAI_43_44,
    text: 'ประเทศไทยนับจำนวนประชากรตามพฤตินัยของประเทศ ภาค และจังหวัดต่าง ๆ คือ นับประชากรตามสถานที่ที่บุคคลนั้นกินอยู่หลับนอนเป็นปกติ หรือเป็นประจำในทางประชากรศาสตร์เรียกได้ตามข้อใด',
    choices: [
      'การรายงานจำนวนประชากร',
      'การสำรวจประชากร',
      'การสำมะโนประชากร',
      'การจำแนกประชากร'
    ],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3 (การสำมะโนประชากร)'
  },
  {
    id: 'p65_a45', topicGroup: 'thai', subCat: 'SC_T2_S',
    text: 'คนขยันเรียนทุกคนมีความรับผิดชอบ คนมีความรับผิดชอบทุกคนประสบความสำเร็จในชีวิต ข้อใดไม่สอดคล้องกับข้อความข้างต้น',
    choices: [
      'คนขยันเรียนไม่ทุกคนไม่ประสบความสำเร็จในชีวิต',
      'คนขยันเรียนส่วนน้อยประสบความสำเร็จในชีวิต',
      'คนขยันเรียนส่วนมากไม่ประสบความสำเร็จในชีวิต',
      'คนขยันเรียนบางคนไม่ประสบความสำเร็จในชีวิต'
    ],
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_a46', topicGroup: 'thai', subCat: 'SC_T2_S',
    passage: 'ข้อมูล "การปฏิบัติการให้ความช่วยเหลือเบื้องต้นหรือการรักษาพยาบาลขั้นแรกแก่ผู้ที่ได้รับอุบัติเหตุหรือผู้ป่วยโดยปัจจุบันทันด่วนมีความสำคัญและจำเป็นมาก เพราะจะทำให้ช่วยลดความร้ายแรงของอุบัติเหตุหรือการเจ็บป่วยนั้น รวมทั้งช่วยให้แพทย์ทราบสาเหตุและสามารถวินิจฉัยได้ถูกต้องและรวดเร็ว ถ้ามีข้อมูลจากผู้ปฐมพยาบาล"',
    text: 'ข้อสรุปใดสอดคล้องกับข้อมูลข้างต้น',
    choices: [
      'การไม่รักษาพยาบาลขั้นแรกจะไม่ช่วยลดความร้ายแรงของอุบัติเหตุ',
      'การไม่ให้ความร่วมมือเบื้องต้นจะทำให้แพทย์ไม่สามารถวินิจฉัยได้ถูกต้องและรวดเร็ว',
      'แพทย์ที่ไม่มีข้อมูลจากผู้ปฐมพยาบาลจะไม่สามารถวินิจฉัยได้ถูกต้องและรวดเร็ว',
      'แพทย์ไม่สามารถวินิจฉัยได้ถูกต้องและรวดเร็ว ถ้าไม่มีข้อมูลจากผู้ปฐมพยาบาล'
    ],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3'
  },
  {
    id: 'p65_a47', topicGroup: 'thai', subCat: 'SC_T2_S',
    passage: '"หนังสือเป็นอาหารบำรุงสมองเป็นช่องทางที่แน่นอนที่สุดของมนุษย์ในอันที่จะสร้างสรรค์อำนาจแห่งจิตและเป็นมิตรแท้ที่จะนำมนุษย์ไปสู่ความสำเร็จอีกทั้งการอ่านหนังสือเป็นการเพิ่มศักยภาพให้ตัวเรามีพัฒนา"',
    text: 'ข้อใดสอดคล้องกับข้อความข้างต้น',
    choices: [
      'หนังสือเป็นมิตรแท้ของมนุษย์',
      'สิ่งที่มนุษย์ไปสู่ความล้มเหลวนั้นไม่ใช่หนังสือ',
      'การอ่านหนังสือทำให้มนุษย์มีการพัฒนา',
      'การมีมิตรแท้เกิดจากการอ่านหนังสือ'
    ],
    correct: 0,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 1'
  },
  {
    id: 'p65_a48', topicGroup: 'thai', subCat: 'SC_T2_S',
    passage: '"การพัฒนาชุมชนที่มีประสิทธิภาพจะต้องพัฒนาทั้งระบบ ทั้งการพัฒนาบุคลากรให้มีความรู้ความสามารถและการพัฒนาขีดความสามารถในเทคโนโลยี นอกเหนือจากสิ่งอื่นใดในการพัฒนาจะต้องปลูกฝังจิตใจจิตสำนึก ให้แก่บุคลากรในองค์กรนั้นด้วย โดยให้ทุกคนตระหนักเสมอว่าองค์กรจะประสบความสำเร็จได้ด้วยพนักงานทุกๆ คน"',
    text: 'ข้อความข้างต้นสอดคล้องกับข้อใด',
    choices: [
      'การพัฒนาชุมชนที่ไม่มีประสิทธิภาพจะไม่พัฒนาทั้งระบบ',
      'การพัฒนาชุมชนที่ไม่มีประสิทธิภาพจะพัฒนาทั้งระบบ',
      'การพัฒนาชุมชนเพียงบางระบบจะทำให้การพัฒนานั้นไม่มีประสิทธิภาพ',
      'การพัฒนาชุมชนเพียงบางระบบจะทำให้การพัฒนานั้นมีประสิทธิภาพ'
    ],
    correct: 2,
    explanation: 'จากหลักตรรกะ: มีประสิทธิภาพ → พัฒนาทั้งระบบ ดังนั้นไม่พัฒนาทั้งระบบ (พัฒนาเพียงบางระบบ) → ไม่มีประสิทธิภาพ (ข้อ 3)'
  },
  {
    id: 'p65_a49', topicGroup: 'thai', subCat: 'SC_T2_S',
    passage: '"ตามกฎหมายแรงงาน ได้บัญญัติห้ามมิให้คนทำงานที่มีเสียงเกิน 85 เดซิเบล เป็นเวลานาน 8 ชั่วโมง ใน 5 วันของสัปดาห์"',
    text: 'ข้อใดสอดคล้องกับข้อความข้างต้น',
    choices: [
      'คนงานจะทำงาน 8 ชั่วโมง ใน 5 วัน ในที่ที่มีเสียงดังเกินกว่า 85 เดซิเบลไม่ได้',
      'ในหนึ่งสัปดาห์คนงานสามารถทำงานวันละ 8 ชั่วโมง ติดต่อกันถึง 5 วัน ในที่ที่มีเสียงดังเกิน 85 เดซิเบลได้',
      'คนงานใช้เวลาทำงานวันละ 8 ชั่วโมง ติดต่อกันถึง 5 วัน ในที่ที่มีเสียงดังเกิน 85 เดซิเบลไม่ได้',
      'คนงานอาจทำงานวันละ 8 ชั่วโมง ติดต่อกันถึง 5 วัน ในที่ที่มีเสียงดังเกิน 85 เดซิเบลได้'
    ],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3'
  },
  {
    id: 'p65_a50', topicGroup: 'thai', subCat: 'SC_T2_S',
    passage: 'ข้อมูล "สารที่ตกตะกอนจะมีความสำคัญต่อระบบนิเวศน์ เนื่องจากแสงอาทิตย์ไม่สามารถส่องผ่านลงสู่น้ำได้ สัตว์น้ำและพืชใต้น้ำบางชนิดต้องอาศัยแสงอาทิตย์เพื่อการดำรงชีพ นอกจากนั้น น้ำของสารที่ตกตะกอนยังไม่สามารถนำไปใช้เพื่อการบริโภคได้"',
    text: 'ข้อสรุปใดสอดคล้องกับข้อมูลข้างต้น',
    choices: [
      'สารที่ไม่ตกตะกอนจะไม่มีความสำคัญต่อระบบนิเวศน์',
      'สารที่ไม่ตกตะกอน แสงอาทิตย์จะสามารถส่องผ่านลงไปใต้น้ำได้',
      'น้ำที่สามารถนำไปใช้เพื่อการบริโภคได้ต้องไม่ใช่น้ำของสารที่ตกตะกอน',
      'สัตว์น้ำและพืชใต้น้ำทุกชนิดไม่ต้องอาศัยแสงอาทิตย์เพื่อการดำรงชีวิต'
    ],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3'
  },

  // ── ภาษาอังกฤษ (51–75 / ข้อ 1–25 ในต้นฉบับ) ─────────────────────────
  {
    id: 'p65_e01', topicGroup: 'eng', subCat: 'SC_E1', passage: PASSAGE_ENG_CONV,
    text: 'Item 1: Excuse me, ......(1)...... for the directions?',
    choices: ['Can you help me', 'Have you been', 'How do you do', 'Can I help you'],
    correct: 0,
    explanation: 'ขอความช่วยเหลือถามทางอย่างสุภาพใช้ "Can you help me"'
  },
  {
    id: 'p65_e02', topicGroup: 'eng', subCat: 'SC_E1', passage: PASSAGE_ENG_CONV,
    text: 'Item 2: I want to go to the National museum, ......(2)......?',
    choices: ['Can you send me?', 'Could I take a bus?', 'Can I walk?', 'Can I call you back?'],
    correct: 2,
    explanation: 'B ตอบว่า "You can walk only takes 5 minutes." ดังนั้นคำถามคือ "Can I walk?"'
  },
  {
    id: 'p65_e03', topicGroup: 'eng', subCat: 'SC_E1', passage: PASSAGE_ENG_CONV,
    text: 'Item 3: ......(3)...... and you\'ll see it opposite the street.',
    choices: ['There is traffic lights', 'Go along street', 'Get to the bus', 'Go by bus'],
    correct: 1,
    explanation: 'เฉลยตามต้นฉบับ ก.พ.: ข้อ 2 (Go along street)'
  },
  {
    id: 'p65_e04', topicGroup: 'eng', subCat: 'SC_E1', passage: PASSAGE_ENG_CONV,
    text: 'Item 4: ......(4)......?  (Response: Yes, there is a crosswalk for you.)',
    choices: ['Do you know this street?', 'Do I walk through the bar?', 'Do I need cross the road?', 'Do I see the bus?'],
    correct: 2,
    explanation: 'คำตอบพูดถึงทางม้าลาย (crosswalk) จึงตรงกับคำถามเรื่องการข้ามถนน (cross the road)'
  },
  {
    id: 'p65_e05', topicGroup: 'eng', subCat: 'SC_E1', passage: PASSAGE_ENG_CONV,
    text: 'Item 5: ......(5)......  (Response: You\'re welcome.)',
    choices: ["Don't worry", 'Thank you for your help', 'Here you are', 'Thanks for spending time'],
    correct: 1,
    explanation: 'ก่อนคำตอบ "You\'re welcome." ใช้ "Thank you for your help"'
  },
  {
    id: 'p65_e06', topicGroup: 'eng', subCat: 'SC_E2',
    text: 'He lost his dog out of the house. He offered a .......... for the person who finds his dog.',
    choices: ['award', 'prize', 'present', 'reward'],
    correct: 3,
    explanation: 'สินน้ำใจ/เงินรางวัลสำหรับผู้ช่วยตามหาของหรือสุนัขที่หาย ใช้ reward'
  },
  {
    id: 'p65_e07', topicGroup: 'eng', subCat: 'SC_E2',
    text: 'They want to install electricity and help villages in ............. areas with no electricity.',
    choices: ['remote', 'resign', 'renovate', 'reclaim'],
    correct: 0,
    explanation: 'remote areas = พื้นที่ห่างไกล'
  },
  {
    id: 'p65_e08', topicGroup: 'eng', subCat: 'SC_E2',
    text: 'Good management is ............. for running a megaproject.',
    choices: ['eligible', 'essentials', 'extreme', 'effortless'],
    correct: 1,
    explanation: 'essential(s) = สิ่งจำเป็นอย่างยิ่ง (เฉลยตามต้นฉบับ ก.พ. ข้อ 2)'
  },
  {
    id: 'p65_e09', topicGroup: 'eng', subCat: 'SC_E2',
    text: 'Illnesses of diabetes ....... go away ................',
    choices: ['separately', 'negatively', 'completely', 'simultaneously'],
    correct: 1,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 2'
  },
  {
    id: 'p65_e10', topicGroup: 'eng', subCat: 'SC_E2',
    text: 'It is ....... at the mall today. There are people everywhere so I go to the market instead.',
    choices: ['crowded', 'vacant', 'empty', 'moderate'],
    correct: 0,
    explanation: 'crowded = แออัด (ตรงกับ "There are people everywhere")'
  },
  {
    id: 'p65_e11', topicGroup: 'eng', subCat: 'SC_E3',
    text: 'Her husband ............. several years ago, so she is now a single mom, taking care of her three children.',
    choices: ['die', 'died', 'has died', 'to die'],
    correct: 1,
    explanation: 'มีคำว่า "several years ago" ใช้ Past Simple Tense → died'
  },
  {
    id: 'p65_e12', topicGroup: 'eng', subCat: 'SC_E3',
    text: 'She is fond ............. cappuccinos. She has one every day.',
    choices: ['at', 'of', 'with', 'about'],
    correct: 1,
    explanation: 'สำนวน be fond of = ชอบ, โปรดปราน'
  },
  {
    id: 'p65_e13', topicGroup: 'eng', subCat: 'SC_E3',
    text: "You don't allow anyone ............. in this area.",
    choices: ['smoke', 'smokes', 'to smoke', 'to smoking'],
    correct: 2,
    explanation: 'โครงสร้าง allow + someone + to + V.inf → to smoke'
  },
  {
    id: 'p65_e14', topicGroup: 'eng', subCat: 'SC_E3',
    text: '............. is the cheapest place to go on holiday?',
    choices: ['What', 'Which', 'Why', 'Where'],
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4 (Where)'
  },
  {
    id: 'p65_e15', topicGroup: 'eng', subCat: 'SC_E3',
    text: 'I need your help to report. The data is very .............',
    choices: ['confuse', 'confused', 'confusing', 'confusion'],
    correct: 2,
    explanation: 'ข้อมูลเป็นสิ่งที่ก่อให้เกิดความสับสน ใช้ V.ing (confusing)'
  },
  {
    id: 'p65_e16', topicGroup: 'eng', subCat: 'SC_E3',
    text: 'The bank robbery ....... I told you about is in the newspaper.',
    choices: ['when', 'which', 'where', 'whom'],
    correct: 1,
    explanation: 'ขยายสิ่งของ/เหตุการณ์ (The bank robbery) ใช้ relative pronoun which'
  },
  {
    id: 'p65_e17', topicGroup: 'eng', subCat: 'SC_E2',
    text: 'It is too dark here. The lights need to be .........',
    choices: ['adjusted', 'practiced', 'destroyed', 'suggested'],
    correct: 0,
    explanation: 'adjust = ปรับแต่ง (มืดเกินไป ไฟจำเป็นต้องได้รับการปรับ)'
  },
  {
    id: 'p65_e18', topicGroup: 'eng', subCat: 'SC_E3',
    text: 'Dogs often ....... when greeting people or other animals.',
    choices: ['bark', 'to bark', 'barked', 'is barking'],
    correct: 0,
    explanation: 'ข้อเท็จจริงทั่วไปและประธานพหูพจน์ (Dogs) ใช้ Present Simple → bark'
  },
  {
    id: 'p65_e19', topicGroup: 'eng', subCat: 'SC_E2',
    text: 'The word "Complimentary" in line ... is the closest meaning of the word .......',
    choices: ['free', 'delicious', 'congratulatory', 'plentiful'],
    correct: 0,
    explanation: 'complimentary = ฟรี / ไม่เสียค่าใช้จ่าย (free)'
  },
  {
    id: 'p65_e20', topicGroup: 'eng', subCat: 'SC_E2',
    text: 'The doctor ......... that I have to exercise regularly.',
    choices: ['presented', 'claimed', 'interviewed', 'recommended'],
    correct: 3,
    explanation: 'recommend = แนะนำ (แพทย์แนะนำให้ออกกำลังกายสม่ำเสมอ)'
  },
  {
    id: 'p65_e21', topicGroup: 'eng', subCat: 'SC_E3',
    text: 'I need your help to report. The data is very .........',
    choices: ['confused', 'confusion', 'confusing', 'confuse'],
    correct: 2,
    explanation: 'ขยายประธานที่เป็นสิ่งของ (The data) ใช้ adjective -ing → confusing'
  },
  {
    id: 'p65_e22', topicGroup: 'eng', subCat: 'SC_E4', passage: PASSAGE_ENG_READING,
    text: 'The family was traveling to ............ .',
    choices: ['California', 'Niagara Falls', 'see a doctor', 'the hospital'],
    correct: 0,
    explanation: 'ประโยคแรกระบุชัดเจน: "when we set out with Mother for California."'
  },
  {
    id: 'p65_e23', topicGroup: 'eng', subCat: 'SC_E4', passage: PASSAGE_ENG_READING,
    text: 'The person telling this story is probably',
    choices: ['the father', 'the mother', 'the grandmother', 'an older child'],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3'
  },
  {
    id: 'p65_e24', topicGroup: 'eng', subCat: 'SC_E4', passage: PASSAGE_ENG_READING,
    text: 'We can assume from this passage that',
    choices: [
      'Lill was the last child in the family',
      "Mother's family had never seen the children before",
      "Mother's relatives visited the family regularly",
      'Lill was the most misbehaved child on the tram'
    ],
    correct: 1,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 2'
  },
  {
    id: 'p65_e25', topicGroup: 'eng', subCat: 'SC_E4', passage: PASSAGE_ENG_READING,
    text: 'The phrase "to show us off in the best possible light" means .......... .',
    choices: [
      'to introduce us during the daytime',
      'to represent us clearly',
      'to have them see the good side of us',
      'to let everyone know what we were really like'
    ],
    correct: 2,
    explanation: 'show someone off in the best possible light = แสดงให้เห็นด้านที่ดีที่สุดของเรา'
  },

  // ── ความรู้และลักษณะการเป็นข้าราชการที่ดี (76–100 / ข้อ 1–25 ในต้นฉบับ) ──
  {
    id: 'p65_l01', topicGroup: 'law', subCat: 'SC_L3',
    text: 'ข้อใดไม่ถูกต้องตาม พระราชบัญญัติระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534',
    choices: ['อำเภอเป็นราชการส่วนภูมิภาค', 'กระทรวงเป็นราชการส่วนกลาง', 'กรมเป็นราชการส่วนกลาง', 'เทศบาลเป็นส่วนภูมิภาค'],
    correct: 3,
    explanation: 'เทศบาลเป็นองค์กรปกครองส่วนท้องถิ่น ไม่ใช่ส่วนภูมิภาค'
  },
  {
    id: 'p65_l02', topicGroup: 'law', subCat: 'SC_L3',
    text: 'ข้อใดกล่าวผิดเกี่ยวกับหัวหน้าคณะผู้แทน',
    choices: [
      'บังคับบัญชาข้าราชการทางการเมือง',
      'บริหารราชการตามกฎหมายและระเบียบแบบแผนของทางราชการ',
      'บังคับบัญชาบุคคลในคณะผู้แทน',
      'บริหารราชการตามที่คณะรัฐมนตรี กระทรวง ทบวง กรม มอบหมาย หรือตามที่นายกรัฐมนตรีสั่งการ'
    ],
    correct: 0,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 1'
  },
  {
    id: 'p65_l03', topicGroup: 'law', subCat: 'SC_L3',
    text: 'นายอำเภอไม่มีสิทธิไกล่เกลี่ยและประนอมข้อพิพาทคดีใด',
    choices: ['ความผิดเรื่องเพศ', 'ความผิดยักยอกทรัพย์', 'ความผิดฐานหมิ่นประมาท', 'ความผิดทางแพ่ง'],
    correct: 0,
    explanation: 'ความผิดเกี่ยวกับเพศเป็นคดีที่ไม่สามารถไกล่เกลี่ยประนอมข้อพิพาทโดยนายอำเภอได้'
  },
  {
    id: 'p65_l04', topicGroup: 'law', subCat: 'SC_L3',
    text: 'การยุบส่วนราชการให้ตราเป็นกฎหมายใด',
    choices: ['พระราชบัญญัติ', 'พระราชกฤษฎีกา', 'พระราชกำหนด', 'กฎกระทรวง'],
    correct: 1,
    explanation: 'การยุบส่วนราชการตราเป็นพระราชกฤษฎีกา'
  },
  {
    id: 'p65_l05', topicGroup: 'law', subCat: 'SC_L3',
    text: 'ส่วนราชการระดับกรมตั้งแต่สองส่วนราชการขึ้นไปอยู่ภายใต้กลุ่มภารกิจเดียวกัน ผู้ใดเป็นหัวหน้ากลุ่มภารกิจรับผิดชอบราชการและบังคับบัญชาข้าราชการของส่วนราชการในกลุ่มภารกิจนั้น',
    choices: ['ปลัดกระทรวง', 'รองปลัดกระทรวง', 'อธิบดี', 'รองอธิบดี'],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3'
  },
  {
    id: 'p65_l06', topicGroup: 'law', subCat: 'SC_L3',
    text: 'ข้อใดคือหน้าที่ของผู้ว่าราชการจังหวัด',
    choices: [
      'กำหนดนโยบายและคำสั่งจากนายกรัฐมนตรีในฐานะหัวหน้ารัฐบาล คณะรัฐมนตรี กระทรวง ทบวง กรม มาปฏิบัติการให้เหมาะสมกับท้องที่และประชาชน',
      'บังคับบัญชาข้าราชการฝ่ายบริหารส่วนภูมิภาคและมิใช่ราชการส่วนภูมิภาคที่ปฏิบัติหน้าที่ในเขตจังหวัด',
      'บริหารงบประมาณตามกฎหมาย ระเบียบแบบแผนทางราชการ',
      'กำกับดูแลการบริหารราชการส่วนท้องถิ่นตามกฎหมาย'
    ],
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_l07', topicGroup: 'law', subCat: 'SC_L4',
    text: 'หน่วยงานใดเป็นผู้กำหนด แพลตฟอร์มดิจิทัลกลางไปใช้ในการบริการประชาชนและการประสานงานระหว่างหน่วยงาน',
    choices: [
      'สำนักงานพัฒนาเศรษฐกิจและสังคมแห่งชาติ',
      'ก.พ.ร.',
      'สำนักงานพัฒนารัฐบาลดิจิทัลกลาง (องค์กรมหาชน)',
      'สำนักงานคณะกรรมการกฤษฎีกา'
    ],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3 (สพร. / DGA)'
  },
  {
    id: 'p65_l08', topicGroup: 'law', subCat: 'SC_L4',
    text: 'ให้ส่วนราชการคำนวณรายจ่ายต่อหน่วยของงานบริการสาธารณะที่อยู่ในความรับผิดชอบแล้วรายงานให้หน่วยงานใดทราบ',
    choices: ['สำนักงบประมาณ', 'กรมบัญชีกลาง', 'ก.พ.ร.', 'ถูกทุกข้อ'],
    correct: 3,
    explanation: 'ต้องรายงานทั้งสำนักงบประมาณ กรมบัญชีกลาง และ ก.พ.ร. (ถูกทุกข้อ)'
  },
  {
    id: 'p65_l09', topicGroup: 'law', subCat: 'SC_L4',
    text: 'ในกรณีเกิดปัญหาและอุปสรรคที่เกิดจากการดำเนินการของส่วนราชการหรือระเบียบข้อบังคับที่ออกโดยส่วนราชการอื่นให้ส่วนราชการปฏิบัติตามข้อใด',
    choices: [
      'ให้ดำเนินการแก้ไขปัญหาและอุปสรรคโดยเร็ว',
      'ให้ส่วนราชการรายงาน ก.พ.ร. ทราบ',
      'แจ้งให้ส่วนราชการที่เกี่ยวข้องทราบเพื่อดำเนินการแก้ไขปรับปรุงโดยเร็วต่อไป',
      'ถูกทั้ง 2 และ 3'
    ],
    correct: 3,
    explanation: 'แจ้งส่วนราชการที่เกี่ยวข้องเพื่อแก้ไข และรายงานให้ ก.พ.ร. ทราบ (ถูกทั้ง 2 และ 3)'
  },
  {
    id: 'p65_l10', topicGroup: 'law', subCat: 'SC_L4',
    text: 'ในกรณีที่ภารกิจใดมีความเกี่ยวข้องกับหลายส่วนราชการหรือเป็นภารกิจที่ใกล้เคียงหรือต่อเนื่องกัน ให้ส่วนราชการที่เกี่ยวข้องนั้นกำหนดแนวทางการปฏิบัติราชการเพื่อให้เกิดการบริหารตามข้อใดโดยมุ่งให้เกิดผลสัมฤทธิ์ต่อภารกิจของรัฐ',
    choices: [
      'การบริหารราชการเพื่อประโยชน์สุขของประชาชน',
      'การบริหารราชการแบบบูรณาการร่วมกัน',
      'การประชุมแบบบูรณาการร่วมกัน',
      'การจัดทำแผนแบบบูรณาการร่วมกัน'
    ],
    correct: 1,
    explanation: 'การบริหารราชการแบบบูรณาการร่วมกัน'
  },
  {
    id: 'p65_l11', topicGroup: 'law', subCat: 'SC_L4',
    text: 'ให้ส่วนราชการจัดให้มีการกระจายอำนาจการตัดสินใจเกี่ยวกับการสั่งการอนุญาต อนุมัติ การปฏิบัติราชการ หรือการดำเนินการอื่นใดของผู้ดำรงตำแหน่งใดให้แก่ผู้ดำรงตำแหน่งที่มีหน้าที่รับผิดชอบในการดำเนินการในเรื่องนั้นโดยตรง เป็นการบริหารราชการตามข้อใด',
    choices: [
      'เกิดผลสัมฤทธิ์ต่อภารกิจรัฐ',
      'เกิดประโยชน์สุขของประชาชน',
      'ลดขั้นตอนปฏิบัติงาน',
      'เกิดความคุ้มค่าในเชิงภาครัฐ'
    ],
    correct: 2,
    explanation: 'การกระจายอำนาจการตัดสินใจอยู่ในหมวดการลดขั้นตอนการปฏิบัติงาน'
  },
  {
    id: 'p65_l12', topicGroup: 'law', subCat: 'SC_L3',
    text: 'การรักษาราชการแทน ตาม พ.ร.บ. ระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534',
    choices: [
      'รมต - รมต ทบวง',
      'เลขานุการกระทรวง - รองเลขานุการทบวง',
      'ปลัดกระทรวง - รองปลัดทบวง',
      'ไม่บังคับใช้กระทรวงที่เกี่ยวกับทหาร'
    ],
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_l13', topicGroup: 'law', subCat: 'SC_L8',
    text: 'เจ้าหน้าที่ในข้อใดไม่สามารถพิจารณาคำสั่งทางปกครองได้',
    choices: ['เคยเป็นผู้แทนโดยชอบธรรม', 'เป็นลูกจ้างของคู่กรณี', 'เคยเป็นคู่หมั้นของคู่กรณี', 'เป็นญาติเกี่ยวพันทางแต่งงานนับได้เพียงสามชั้น'],
    correct: 0,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 1'
  },
  {
    id: 'p65_l14', topicGroup: 'law', subCat: 'SC_L8',
    text: 'การอุทธรณ์คำสั่งทางปกครองในกรณีที่คำสั่งทางปกครองใดไม่ได้ออกโดยรัฐมนตรี และไม่มีกฎหมายกำหนดขั้นตอนอุทธรณ์ ในฝ่ายปกครองไว้เป็นการเฉพาะ ให้คู่กรณีอุทธรณ์คำสั่งทางปกครองนั้นโดยยื่นต่อใคร',
    choices: [
      'เจ้าหน้าที่ผู้ทำคำสั่งทางปกครอง',
      'ผู้ที่ได้รับมอบหมายในการบังคับทางการปกครอง',
      'ผู้มีอำนาจพิจารณาคำอุทธรณ์',
      'ศาลปกครอง'
    ],
    correct: 0,
    explanation: 'ยื่นคำอุทธรณ์ต่อเจ้าหน้าที่ผู้ทำคำสั่งทางปกครองนั้นภายใน 15 วัน'
  },
  {
    id: 'p65_l15', topicGroup: 'law', subCat: 'SC_L4',
    text: 'การบริการประชาชนและการติดต่อประสานงานระหว่างส่วนราชการด้วยกัน ต้องกระทำโดยวิธีใด',
    choices: ['แพลตฟอร์มดิจิทัลกลาง', 'แจ้งผ่านเครือข่ายสารสนเทศ', 'ประกาศ ณ ที่ทำการของหน่วยงานของรัฐ', 'ถูกทุกข้อ'],
    correct: 0,
    explanation: 'ตาม พ.ร.ฎ. ว่าด้วยหลักเกณฑ์และวิธีการบริหารกิจการบ้านเมืองที่ดี ให้ใช้แพลตฟอร์มดิจิทัลกลาง'
  },
  {
    id: 'p65_l16', topicGroup: 'law', subCat: 'SC_L8',
    text: 'คู่กรณีมีคำขอให้เจ้าหน้าที่พิจารณาใหม่ได้ตามข้อใด',
    choices: [
      'มีพยานหลักฐานใหม่ อันอาจทำให้ข้อเท็จจริงที่ฟังเป็นยุติไปแล้วเปลี่ยนไปในสาระสำคัญ',
      'คู่กรณีได้เข้ามาในกระบวนการพิจารณาทางปกครองแล้ว',
      'เจ้าหน้าที่ทำคำสั่งทางปกครองโดยมิชอบ',
      'คำสั่งทางปกครองได้ออกโดยไม่เป็นประโยชน์แก่คู่กรณี'
    ],
    correct: 0,
    explanation: 'กรณีมีพยานหลักฐานใหม่อันอาจทำให้ข้อเท็จจริงที่ฟังเป็นยุติแล้วเปลี่ยนไปในสาระสำคัญ'
  },
  {
    id: 'p65_l17', topicGroup: 'law', subCat: 'SC_L8',
    text: 'การจัดทำคำสั่งทางปกครองเป็นหนังสือต้องระบุรายละเอียดตามข้อใด',
    choices: [
      'วัน เดือน ปี ที่คำสั่ง ชื่อของเจ้าหน้าที่ผู้ทำคำสั่ง และลายมือชื่อเจ้าหน้าที่ผู้ทำคำสั่ง',
      'วัน เดือน ปี ที่คำสั่ง ชื่อตำแหน่งของเจ้าหน้าที่ผู้ทำคำสั่ง และลายมือชื่อเจ้าหน้าที่ผู้ทำคำสั่ง',
      'ชื่อและลายมือชื่อของผู้ขอ ชื่อของเจ้าหน้าที่ผู้ทำคำสั่งและลายมือชื่อเจ้าหน้าที่ผู้ทำคำสั่งนั้น',
      'ชื่อและลายมือชื่อของผู้ขอ วัน เดือน ปี ที่คำสั่ง ชื่อของเจ้าหน้าที่ผู้ทำคำสั่งและลายมือชื่อเจ้าหน้าที่ผู้ทำคำสั่งนั้น'
    ],
    correct: 2,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 3'
  },
  {
    id: 'p65_l18', topicGroup: 'law', subCat: 'SC_L8',
    text: 'ข้อใดกล่าวถูกต้องเกี่ยวกับการแก้ไขคำสั่งทางปกครอง',
    choices: [
      'คำสั่งทางปกครองที่มีข้อผิดพลาดเล็กน้อยหรือผิดหลงเล็กน้อยนั้น เจ้าหน้าที่อาจแก้ไขเพิ่มเติมได้เสมอ',
      'การแก้ไขเพิ่มเติมคำสั่งทางปกครองต้องแจ้งผู้บังคับบัญชาทราบก่อนเสมอ',
      'การแก้ไขเพิ่มเติมคำสั่งทางปกครองต้องมีคำขอของคู่กรณี',
      'ถูกทุกข้อ'
    ],
    correct: 0,
    explanation: 'ข้อผิดพลาดเล็กน้อยหรือผิดหลงเล็กน้อย เจ้าหน้าที่อาจแก้ไขเพิ่มเติมได้เสมอ'
  },
  {
    id: 'p65_l19', topicGroup: 'law', subCat: 'SC_L7',
    text: 'นายแดงเป็นผู้ช่วยนายทะเบียนเขต ทำการเปลี่ยนแปลงย้ายนายดำย้ายเข้าทะเบียนโดยมิชอบ นายแดงกระทำผิดตามข้อใด',
    choices: ['เรียกรับสินบน', 'ปลอมแปลงเอกสาร', 'ใช้ตราประทับทำอย่างอื่น', 'ยักยอกทรัพย์'],
    correct: 1,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 2 (ปลอมแปลงเอกสาร)'
  },
  {
    id: 'p65_l20', topicGroup: 'law', subCat: 'SC_L6',
    text: 'ข้อใดมิใช่การทำละเมิดในขณะปฏิบัติหน้าที่',
    choices: [
      'ปลัดออกไปตรวจราชการในพื้นที่แล้วเกิดอุบัติเหตุ ทำให้ประชาชนเสียหาย',
      'ข้าราชการที่ได้รับหน้าที่ดูแลพัสดุ แต่ลืมล็อกห้องพัสดุ ทำให้มีโจรเข้าไปขโมยของ',
      'หัวหน้าราชการไม่ดูแลผู้ใต้บังคับบัญชาให้อยู่ในกฎระเบียบ ทำให้เจ้าหน้าที่ในบังคับบัญชาทำการยักยอกทรัพย์ของหน่วยงาน',
      'ตำรวจตั้งด่านตรวจ ระหว่างตรวจได้บันดาลโทสะทำร้ายร่างกายประชาชน'
    ],
    correct: 3,
    explanation: 'เฉลยตามต้นฉบับ ก.พ. 29 พ.ค. 2565 เช้า: ข้อ 4'
  },
  {
    id: 'p65_l21', topicGroup: 'law', subCat: 'SC_L8',
    text: 'ในกรณีผู้เสียหายยื่นคำขอต่อหน่วยงานของรัฐเพื่อให้รัฐพิจารณาชดใช้ค่าสินไหมทดแทนสำหรับความเสียหายเนื่องจากความเชื่อโดยสุจริตในความคงอยู่ของคำสั่งทางปกครองได้ภายในกี่วัน',
    choices: ['60 วัน', '90 วัน', '120 วัน', '180 วัน'],
    correct: 3,
    explanation: 'ต้องยื่นคำขอภายใน 180 วันนับแต่วันที่รู้ถึงความเสียหาย'
  },
  {
    id: 'p65_l22', topicGroup: 'law', subCat: 'SC_L6',
    text: 'กระทำผิดละเมิดในการปฏิบัติหน้าที่ต้องฟ้องใคร และฟ้องต่อศาลใด',
    choices: [
      'ฟ้องหน่วยงานรัฐที่เจ้าหน้าที่สังกัดต่อศาลปกครอง',
      'ฟ้องเจ้าหน้าที่ต่อศาลปกครอง',
      'ฟ้องหน่วยงานรัฐที่เจ้าหน้าที่สังกัดต่อศาลยุติธรรม',
      'ฟ้องเจ้าหน้าที่ต่อศาลยุติธรรม'
    ],
    correct: 0,
    explanation: 'ตาม พ.ร.บ. ความรับผิดทางละเมิดของเจ้าหน้าที่ ให้ผู้เสียหายฟ้องหน่วยงานของรัฐที่เจ้าหน้าที่สังกัดต่อศาลปกครอง'
  },
  {
    id: 'p65_l23', topicGroup: 'law', subCat: 'SC_L5',
    text: 'สภากลาโหม จัดทำประมวลจริยธรรมสำหรับเจ้าหน้าที่ตามข้อใด',
    choices: ['ข้าราชการทางการเมือง', 'ข้าราชการทหาร', 'ข้าราชการพลเรือนกลาโหม', 'ถูกทั้งข้อ 2 และ 3'],
    correct: 3,
    explanation: 'สภากลาโหมจัดทำประมวลจริยธรรมสำหรับข้าราชการทหารและข้าราชการพลเรือนกลาโหม'
  },
  {
    id: 'p65_l24', topicGroup: 'law', subCat: 'SC_L5',
    text: 'กฎหมายว่าด้วยมาตรฐานทางจริยธรรม มีวัตถุประสงค์เพื่อข้อใด',
    choices: [
      'เพื่อเป็นหลักในการจัดทำประมวลจริยธรรมของหน่วยงานของรัฐ',
      'เพื่อให้การจัดทำประมวลจริยธรรมเป็นไปด้วยความเรียบร้อยและมีมาตรฐานเดียวกัน',
      'เพื่อให้เจ้าหน้าที่ยึดถือปฏิบัติ',
      'ถูกทุกข้อ'
    ],
    correct: 3,
    explanation: 'ถูกต้องครบทุกข้อตาม พ.ร.บ. มาตรฐานทางจริยธรรม พ.ศ. 2562'
  },
  {
    id: 'p65_l25', topicGroup: 'law', subCat: 'SC_L5',
    text: 'นาย ก เป็นผู้ที่ตั้งใจหาความรู้ พัฒนาตนเองอย่างต่อเนื่อง เพื่อให้งานมีประสิทธิภาพและคุณภาพของงาน ปฏิบัติงานด้วยความรวดเร็วทันต่อเวลา ตรงกับมาตรฐานทางจริยธรรมข้อใด',
    choices: [
      'ซื่อสัตย์ มีจิตสำนึกที่ดี และรับผิดชอบต่อหน้าที่',
      'กล้าตัดสินใจและกระทำในสิ่งที่ถูกต้องชอบธรรม',
      'ดำรงตนเป็นแบบอย่างที่ดีและรักษาภาพลักษณ์ของทางราชการ',
      'มุ่งผลสัมฤทธิ์ของงาน'
    ],
    correct: 3,
    explanation: 'การมุ่งเน้นประสิทธิภาพ คุณภาพ และความรวดเร็วของงานคือมาตรฐาน "มุ่งผลสัมฤทธิ์ของงาน"'
  }
];

export function buildPastExam2565Questions(groupOrder?: string[]): QuestionItem[] {
  const defaultOrder = PAST_EXAM_2565_GROUPS.map(g => g.key);
  const order = groupOrder && groupOrder.length > 0 ? groupOrder : defaultOrder;
  const result: QuestionItem[] = [];
  const used = new Set<string>();

  order.forEach(key => {
    PAST_EXAM_2565_QUESTIONS.forEach(q => {
      if (q.topicGroup === key && !used.has(q.id)) {
        used.add(q.id);
        result.push(q);
      }
    });
  });

  // Append any remaining questions safely
  PAST_EXAM_2565_QUESTIONS.forEach(q => {
    if (!used.has(q.id)) result.push(q);
  });

  return result;
}
