import { QuestionItem, ExamSetSpec } from './types';
import { RAW_QUESTION_BANK, BankQuestion, generateExamFromPool } from '../questionBank';
import { defaultExamSets } from '../examSets';
import { PAST_EXAM_2565_ID, PAST_EXAM_2565_QUESTIONS, buildPastExam2565Questions } from './pastExam2565';

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Convert RAW_QUESTION_BANK questions
const convertedBankQuestions: QuestionItem[] = RAW_QUESTION_BANK.map(q => {
  let gpaCat = 'GPA_LAW';
  if (q.cat === 'math' || q.cat === 'reason') gpaCat = 'GPA_MATH';
  else if (q.cat === 'thai') gpaCat = 'GPA_THAI';
  else if (q.cat === 'eng') gpaCat = 'GPA_ENG';

  let passage = '';
  if (q.table_data?.condition) {
    passage = `🔣 เงื่อนไขที่กำหนด:\n${q.table_data.condition}`;
  } else if (q.context) {
    passage = q.context;
  }

  return {
    id: q.id,
    subCat: q.sub, // preserves specific sub-category code
    text: q.question_text,
    passage: passage || undefined,
    choices: q.options,
    correct: q.correct_answer_index,
    explanation: q.explanation,
    table_data: q.table_data
  };
});

// Convert examSets questions to enhance variety
const convertedExamSets: QuestionItem[] = [];
defaultExamSets.forEach(set => {
  set.categories.forEach(cat => {
    let subCat = 'GPA_MATH';
    if (cat.name.includes('อนุกรม')) subCat = 'SC_M2';
    else if (cat.name.includes('โอเปอเรต')) subCat = 'SC_M1';
    else if (cat.name.includes('เงื่อนไขสัญลักษณ์')) subCat = 'SC_R1';
    else if (cat.name.includes('เงื่อนไขภาษา') || cat.name.includes('เงื่อนไขทางภาษา')) subCat = 'SC_R2';
    else if (cat.name.includes('ตาราง')) subCat = 'SC_M5';
    else if (cat.name.includes('คณิตศาสตร์') || cat.name.includes('โจทย์ปัญหา') || cat.name.includes('คิดวิเคราะห์')) subCat = 'SC_M3';
    else if (cat.name.includes('อุปมา')) subCat = 'SC_T3';
    else if (cat.name.includes('สนทนาภาษาไทย')) subCat = 'SC_T1';
    else if (cat.name.includes('เรียงประโยค') || cat.name.includes('เรียงลำดับ')) subCat = 'SC_T4';
    else if (cat.name.includes('Reading') || cat.name.includes('อ่านจับใจความภาษาอังกฤษ') || cat.name.includes('อ่าน')) subCat = 'SC_E4';
    else if (cat.name.includes('บทความสั้น')) subCat = 'SC_T2_S';
    else if (cat.name.includes('บทความยาว') || cat.name.includes('บทความ') || cat.name.includes('ใจความ')) subCat = 'SC_T2_L';
    else if (cat.name.includes('Conversation') || cat.name.includes('สนทนา')) subCat = 'SC_E1';
    else if (cat.name.includes('Vocabulary') || cat.name.includes('คำศัพท์')) subCat = 'SC_E2';
    else if (cat.name.includes('Grammar') || cat.name.includes('โครงสร้าง')) subCat = 'SC_E3';
    else if (cat.name.includes('ภาษาไทย') || cat.name.includes('การใช้คำ')) subCat = 'GPA_THAI';
    else if (cat.name.includes('ระเบียบบริหาร')) subCat = 'SC_L3';
    else if (cat.name.includes('บริหารกิจการบ้านเมือง') || cat.name.includes('บริหารบ้านเมืองที่ดี')) subCat = 'SC_L4';
    else if (cat.name.includes('วิธีปฏิบัติ')) subCat = 'SC_L8';
    else if (cat.name.includes('157')) subCat = 'SC_L7';
    else if (cat.name.includes('ละเมิด')) subCat = 'SC_L6';
    else if (cat.name.includes('จริยธรรม') || cat.name.includes('ข้าราชการพลเรือน') || cat.name.includes('กฎหมาย') || cat.name.includes('ข้าราชการที่ดี')) subCat = 'SC_L5';

    cat.questions.forEach((q, idx) => {
      let itemSubCat = subCat;
      if (itemSubCat === 'SC_M3' && /\d+\s*,\s*\d+.*จงหาจำนวนถัดไป/.test(q.questionText)) {
        itemSubCat = 'SC_M2';
      } else if (itemSubCat === 'SC_T2_L' && (q.context || '').includes('บทความสั้น')) {
        itemSubCat = 'SC_T2_S';
      } else if (itemSubCat === 'SC_L5' && q.questionText.includes('พ.ร.บ. ระเบียบบริหารราชการแผ่นดิน')) {
        itemSubCat = 'SC_L3';
      }

      convertedExamSets.push({
        id: `es_${set.id}_${idx}_${q.id}`,
        subCat: itemSubCat,
        text: q.questionText,
        passage: q.context,
        choices: q.options,
        correct: q.correctAnswerIndex,
        explanation: q.explanation
      });
    });
  });
});

export const ALL_QUESTIONS: QuestionItem[] = [...convertedBankQuestions, ...convertedExamSets];

// Combined pool including official 2565 past exam continuous passages (deduplicated by ID)
const _combinedSeen = new Set<string>();
export const COMBINED_QUESTION_POOL: QuestionItem[] = [];
[...ALL_QUESTIONS, ...PAST_EXAM_2565_QUESTIONS].forEach(q => {
  if (!_combinedSeen.has(q.id)) {
    _combinedSeen.add(q.id);
    COMBINED_QUESTION_POOL.push(q);
  }
});

// Maps each subCat code to matching GPA category
export const SUBCAT_TO_GPA: Record<string, string> = {
  SC_M1: 'GPA_MATH', SC_M2: 'GPA_MATH', SC_M3: 'GPA_MATH', SC_M4: 'GPA_MATH', SC_M5: 'GPA_MATH',
  SC_R1: 'GPA_MATH', SC_R2: 'GPA_MATH', SC_R3: 'GPA_MATH', SC_T3: 'GPA_MATH',
  SC_T1: 'GPA_THAI', SC_T2: 'GPA_THAI', SC_T2_S: 'GPA_THAI', SC_T2_L: 'GPA_THAI', SC_T4: 'GPA_THAI',
  SC_E1: 'GPA_ENG', SC_E2: 'GPA_ENG', SC_E3: 'GPA_ENG', SC_E4: 'GPA_ENG',
  SC_L1: 'GPA_LAW', SC_L2: 'GPA_LAW', SC_L3: 'GPA_LAW', SC_L4: 'GPA_LAW', SC_L5: 'GPA_LAW', SC_L6: 'GPA_LAW', SC_L7: 'GPA_LAW', SC_L8: 'GPA_LAW',
  GPA_MATH: 'GPA_MATH', GPA_THAI: 'GPA_THAI', GPA_ENG: 'GPA_ENG', GPA_LAW: 'GPA_LAW'
};

const GROUPABLE_SUBCATS = new Set([
  'SC_M5',
  'SC_R1',
  'SC_R2',
  'SC_T2',
  'SC_T2_S',
  'SC_T2_L',
  'SC_E1',
  'SC_E4'
]);

function getPassageGroupKey(q: QuestionItem): string {
  if (!GROUPABLE_SUBCATS.has(q.subCat)) {
    return `solo:${q.id}`;
  }
  if (q.groupId) return `gid:${q.groupId}`;
  const p = (q.passage || '').trim().replace(/\s+/g, ' ');
  if (p.length >= 20) {
    return `pas:${p.slice(0, 140)}`;
  }
  return `solo:${q.id}`;
}

interface QuestionCluster {
  key: string;
  items: QuestionItem[];
  isMulti: boolean;
}

function buildQuestionClusters(items: QuestionItem[]): QuestionCluster[] {
  const map = new Map<string, QuestionItem[]>();
  const order: string[] = [];
  items.forEach(q => {
    const key = getPassageGroupKey(q);
    if (!map.has(key)) {
      map.set(key, []);
      order.push(key);
    }
    map.get(key)!.push(q);
  });
  return order.map(key => {
    const groupItems = map.get(key)!;
    return {
      key,
      items: groupItems,
      isMulti: groupItems.length > 1
    };
  });
}

function getMatchedCategoryPool(subcatId: string): QuestionItem[] {
  let matched: QuestionItem[] = [];
  if (subcatId === 'GPA_MATH') {
    matched = COMBINED_QUESTION_POOL.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_MATH');
  } else if (subcatId === 'GPA_THAI') {
    matched = COMBINED_QUESTION_POOL.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_THAI');
  } else if (subcatId === 'GPA_ENG') {
    matched = COMBINED_QUESTION_POOL.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_ENG');
  } else if (subcatId === 'GPA_LAW') {
    matched = COMBINED_QUESTION_POOL.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_LAW');
  } else {
    matched = COMBINED_QUESTION_POOL.filter(q => q.subCat === subcatId);
    if (matched.length === 0) {
      const gpa = SUBCAT_TO_GPA[subcatId] || 'GPA_MATH';
      matched = COMBINED_QUESTION_POOL.filter(q => SUBCAT_TO_GPA[q.subCat] === gpa);
    }
  }
  return matched;
}

export interface CategoryGroupSummary {
  totalQuestions: number;
  groupCount: number;
  groupedQuestionsCount: number;
  soloCount: number;
}

export function getCategoryGroupSummary(subcatId: string): CategoryGroupSummary {
  if (!subcatId) {
    return { totalQuestions: 0, groupCount: 0, groupedQuestionsCount: 0, soloCount: 0 };
  }
  const matched = getMatchedCategoryPool(subcatId);
  const clusters = buildQuestionClusters(matched);
  const multi = clusters.filter(c => c.isMulti);
  const groupedQuestionsCount = multi.reduce((sum, c) => sum + c.items.length, 0);
  return {
    totalQuestions: matched.length,
    groupCount: multi.length,
    groupedQuestionsCount,
    soloCount: matched.length - groupedQuestionsCount
  };
}

/**
 * Draw questions for a category while preserving intact continuous passage groups
 * (e.g., symbolic conditions, language logic, data tables, reading passages, conversations).
 */
export function fetchGroupedQuestionsBySubcat(
  subcatId: string,
  count: number,
  preferGrouped = false
): QuestionItem[] {
  const matched = getMatchedCategoryPool(subcatId);
  if (matched.length === 0) return [];

  const clusters = buildQuestionClusters(matched);
  const multiClusters = shuffle(clusters.filter(c => c.isMulti));
  const soloClusters = shuffle(clusters.filter(c => !c.isMulti));
  const orderedClusters = preferGrouped && multiClusters.length > 0
    ? [...multiClusters, ...soloClusters]
    : shuffle(clusters);

  const result: QuestionItem[] = [];
  let round = 0;
  let groupSeq = 0;

  while (result.length < count && orderedClusters.length > 0) {
    const cycleClusters = round === 0 ? orderedClusters : (
      preferGrouped && multiClusters.length > 0
        ? [...shuffle(multiClusters), ...shuffle(soloClusters)]
        : shuffle(clusters)
    );

    for (const cluster of cycleClusters) {
      if (result.length >= count) break;

      // Avoid splitting a multi-question passage unless it would exceed a small grace window
      if (
        cluster.isMulti &&
        result.length > 0 &&
        result.length + cluster.items.length > count + 4 &&
        count - result.length <= 3
      ) {
        continue;
      }

      groupSeq += 1;
      const assignedGroupId = cluster.isMulti ? `cg_${subcatId}_${groupSeq}` : undefined;
      cluster.items.forEach((item, idxInCluster) => {
        if (result.length >= count && !cluster.isMulti) return;
        const uniqueId = round === 0 ? item.id : `${item.id}_r${round}_${groupSeq}_${idxInCluster}`;
        result.push({
          ...item,
          id: uniqueId,
          ...(assignedGroupId ? { groupId: assignedGroupId } : {})
        });
      });

      if (result.length >= count) break;
    }

    round += 1;
    if (round > 10) break;
  }

  return result;
}

// Fetch questions for a specific subcat or group (preserves continuous passage groups)
export function fetchQuestionsBySubcat(subcatId: string, count: number): QuestionItem[] {
  return fetchGroupedQuestionsBySubcat(subcatId, count, false);
}

export function fetchQuestionsAll(count: number): QuestionItem[] {
  const shuffled = shuffle(ALL_QUESTIONS);
  if (shuffled.length >= count) return shuffled.slice(0, count);
  const result = [...shuffled];
  while (result.length < count && shuffled.length > 0) {
    result.push({
      ...shuffled[result.length % shuffled.length],
      id: `${shuffled[result.length % shuffled.length].id}_r${result.length}`
    });
  }
  return result.slice(0, count);
}

export async function loadQuestionsForExam(mode: string, setInfo: ExamSetSpec | null): Promise<QuestionItem[]> {
  const bankToItem = (q: BankQuestion): QuestionItem => {
    let passage = '';
    if (q.table_data?.condition) {
      passage = `🔣 เงื่อนไขสัญลักษณ์:\n${q.table_data.condition}`;
    } else if (q.context) {
      passage = q.context;
    }
    return {
      id: q.id,
      subCat: q.sub,
      text: q.question_text,
      passage: passage || undefined,
      choices: q.options,
      correct: q.correct_answer_index,
      explanation: q.explanation,
      table_data: q.table_data
    };
  };

  // 0. Official Past Exam Archive: ก.พ. 29 พ.ค. 2565 Paper เช้า (100 real questions, custom topic order)
  if (setInfo?.id === PAST_EXAM_2565_ID) {
    return buildPastExam2565Questions(setInfo.orderedGroupKeys);
  }

  // 1. Full 100 questions exam ordered by user's custom topic order or starting subject choice
  if (
    setInfo?.isGPA3 ||
    setInfo?.id === 'GPA3001' ||
    setInfo?.id === 'START_PART1' ||
    setInfo?.id === 'START_PART2' ||
    setInfo?.id === 'START_PART3' ||
    setInfo?.q === 100 ||
    mode === 'full_100'
  ) {
    const exam = generateExamFromPool({ mode: 'full_100' });
    const allItems = exam.questions.map(bankToItem);

    if (setInfo?.orderedGroupKeys && setInfo.orderedGroupKeys.length > 0) {
      const groupMatcher = (q: QuestionItem, key: string): boolean => {
        if (key === 'series') return q.subCat === 'SC_M2';
        if (key === 'math') return q.subCat === 'SC_M3' || q.subCat === 'SC_M1' || q.subCat === 'SC_M4';
        if (key === 'symbol') return q.subCat === 'SC_R1';
        if (key === 'logic_lang') return q.subCat === 'SC_R2' || q.subCat === 'SC_R3';
        if (key === 'table') return q.subCat === 'SC_M5';
        if (key === 'analogy') return q.subCat === 'SC_T3';
        if (key === 'thai') return SUBCAT_TO_GPA[q.subCat] === 'GPA_THAI' && q.subCat !== 'SC_T3';
        if (key === 'eng') return SUBCAT_TO_GPA[q.subCat] === 'GPA_ENG';
        if (key === 'law') return SUBCAT_TO_GPA[q.subCat] === 'GPA_LAW';
        return false;
      };
      const used = new Set<string>();
      const ordered: QuestionItem[] = [];
      setInfo.orderedGroupKeys.forEach(key => {
        allItems.forEach(q => {
          if (!used.has(q.id) && groupMatcher(q, key)) {
            used.add(q.id);
            ordered.push(q);
          }
        });
      });
      allItems.forEach(q => {
        if (!used.has(q.id)) ordered.push(q);
      });
      return ordered;
    }

    const part1 = allItems.filter(q => {
      const g = SUBCAT_TO_GPA[q.subCat];
      return g === 'GPA_MATH' || g === 'GPA_THAI';
    });
    const part2 = allItems.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_ENG');
    const part3 = allItems.filter(q => SUBCAT_TO_GPA[q.subCat] === 'GPA_LAW');

    if (setInfo?.id === 'START_PART2') return [...part2, ...part1, ...part3];
    if (setInfo?.id === 'START_PART3') return [...part3, ...part1, ...part2];
    return [...part1, ...part2, ...part3];
  }

  // 2. English Subject (25 questions: ประโยคสนทนาภาษาอังกฤษ 5, คำศัพท์และสำนวน 5, โครงสร้างประโยค 5, อ่านจับใจความภาษาอังกฤษ 10)
  if (setInfo?.id === 'SIM002' || setInfo?.id === 'subject_eng') {
    const exam = generateExamFromPool({ mode: 'subject_eng' });
    return exam.questions.map(bankToItem);
  }

  // 3. Thai Subject (25 questions: ประโยคสนทนาภาษาไทย 5, เรียงประโยค 5, บทความสั้นภาษาไทย 5, บทความยาวภาษาไทย 10)
  if (setInfo?.id === 'SIM_THAI' || setInfo?.id === 'subject_thai') {
    const exam = generateExamFromPool({ mode: 'subject_thai' });
    return exam.questions.map(bankToItem);
  }

  // 4. Math & Logic Subject (25 questions: อนุกรม 5 ⭐, เงื่อนไขสัญลักษณ์ 10, ตาราง 5, คณิตศาสตร์ทั่วไป 5)
  if (setInfo?.id === 'SIM001' || setInfo?.id === 'subject_math') {
    const exam = generateExamFromPool({ mode: 'subject_math' });
    return exam.questions.map(bankToItem);
  }

  // 5. Law Subject (25 questions: ระเบียบบริหารฯ 6, บริหารบ้านเมืองที่ดี 4, วิธีปฏิบัติฯ 4, ละเมิดฯ 4, จริยธรรม 4, ม.157 3)
  if (setInfo?.id === 'SIM003' || setInfo?.id === 'subject_law') {
    const exam = generateExamFromPool({ mode: 'subject_law' });
    return exam.questions.map(bankToItem);
  }

  // 6. Workshop / custom set
  if (mode === 'workshop' && setInfo?.workshopItems) {
    const parts: QuestionItem[] = [];
    setInfo.workshopItems.forEach(item => {
      parts.push(...fetchQuestionsBySubcat(item.id, item.count));
    });
    return parts;
  }

  // 7. Practice by specific category / subcat (shuffles intact continuous passage groups)
  if (mode === 'category') {
    const subcatId = setInfo?.subcatId || 'ALL';
    const targetCount = setInfo?.count || 20;
    if (subcatId !== 'ALL') {
      return fetchGroupedQuestionsBySubcat(subcatId, targetCount, Boolean(setInfo?.preferGrouped));
    }
    return fetchQuestionsAll(targetCount);
  }

  return fetchQuestionsAll(setInfo?.q || 20);
}

/**
 * Reconstruct exact saved questions in original order from saved question IDs.
 * Supports base IDs as well as cycled duplicate suffixes like "_r5".
 */
export function restoreQuestionsByIds(ids: string[]): QuestionItem[] {
  const byId = new Map<string, QuestionItem>();
  ALL_QUESTIONS.forEach(q => {
    if (!byId.has(q.id)) byId.set(q.id, q);
  });
  PAST_EXAM_2565_QUESTIONS.forEach(q => {
    if (!byId.has(q.id)) byId.set(q.id, q);
  });

  const restored: QuestionItem[] = [];
  ids.forEach(rawId => {
    const direct = byId.get(rawId);
    if (direct) {
      restored.push(direct);
      return;
    }
    const baseId = rawId.replace(/_r\d+(?:_\d+_\d+)?$/, '');
    const base = byId.get(baseId);
    if (base) {
      restored.push({ ...base, id: rawId });
    }
  });
  return restored;
}
