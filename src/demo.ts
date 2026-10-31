import { Paper, PlanRow } from './core';

// Fictional, original fixtures: no downloaded papers, user records or research claims.
const rows = [
  ['2020 Replication Checklist', '心理学', '样本量与重复实验如何影响结论？'],
  ['2022 Field Methods', '社会科学', '访谈证据如何支持研究问题？'],
  ['2023 Semantic Maps', '机器人学', '地图中的对象与关系如何更新？'],
  ['2023 Protein Atlas', '生命科学', '怎样区分相关性与机制解释？'],
  ['2023 Learning Design', '教育学', '课程干预的对照组怎样设置？'],
  ['2023 Materials Review', '材料科学', '不同制备条件能否公平比较？'],
  ['2024 Urban Mobility', '社会科学', '城市出行数据存在哪些偏差？'],
  ['2023 Archive Study', '人文学科', '原始档案与作者解释如何对应？'],
  ['2025 Climate Signals', '地球科学', '时间序列的趋势是否稳健？'],
  ['2026 Evidence Notes', '计算机科学', '方法的收益来自哪项设计？消融实验是否充分？'],
  ['2025 Genomics Primer', '生命科学', '数据预处理是否改变效应方向？']
];
export const demoPapers: Paper[] = rows.map(([title, topic, question], i) => ({
  id: `Papers/${topic}/${title.replace(/ /g, '-')}.pdf`, title, year: title.slice(0, 4), topic,
  task: `Reading/${title.replace(/ /g, '-')}.md`,
  notes: [0, 3, 9].includes(i) ? [{ path: `Notes/${title.replace(/ /g, '-')}.md`, prepared: i === 9 }] : [],
  diagrams: [], summary: '虚构演示文献，不是真实论文。' + question,
  question, next: i === 0 ? '回看方法部分并核对样本划分。' : '', takeaway: '', evidence: '',
  position: i === 0 ? '方法部分 · 实验设计' : '', page: i === 0 ? 4 : null,
  percent: i === 0 ? 20 : null, stage: i === 0 ? '粗读' : '待开始',
  origin: i === 0 ? '旧任务' : '未登记', order: Infinity
}));
const phases = ['W1 研究问题与研究设计', 'W2 方法与证据', 'W3 结果与边界', 'W4 比较与研究问题'];
const dates = [['02', '03'], ['04', '05'], ['06', '06'], ['09', '10'], ['11', '12'], ['13', '13'], ['16', '17'], ['18', '19'], ['20', '20'], ['23', '24'], ['25', '26']];
export const demoPlan: PlanRow[] = demoPapers.map((p, i) => ({
  id: p.id, order: i + 1, start: '2026-11-' + dates[i][0], end: '2026-11-' + dates[i][1],
  phase: phases[Math.min(3, Math.floor(i / 3))], question: p.question,
  output: ['问题与研究设计表', '方法与证据对照表', '结果与局限清单', '一页跨文献比较'][Math.min(3, Math.floor(i / 3))]
}));
