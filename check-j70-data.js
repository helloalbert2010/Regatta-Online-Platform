const data = require('./data.json');

console.log('\n=== J70 比赛分析 ===\n');

// J70比赛列表
const j70races = data.races.filter(r => r.division === 'J70');
console.log(`总共有 ${j70races.length} 场J70比赛:\n`);
j70races.forEach(race => {
  console.log(`  Race ID ${race.id}: Race #${race.raceNumber}, 日期: ${race.date}, 状态: ${race.status}`);
});

// J70结果分布
const j70results = data.results.filter(r => [26,27,28,29,30,31,32,33,34,35].includes(r.raceId));
const byRace = {};
j70results.forEach(r => {
  if(!byRace[r.raceId]) byRace[r.raceId] = [];
  byRace[r.raceId].push(r);
});

console.log('\n=== J70 成绩分布 ===\n');
Object.keys(byRace).sort((a,b)=>a-b).forEach(raceId => {
  const results = byRace[raceId];
  console.log(`Race ${raceId}: ${results.length} 条成绩`);
  results.slice(0, 3).forEach(r => {
    const sailor = data.sailors.find(s => s.id === r.sailorId);
    const team = data.teams.find(t => t.id === r.sailorId);
    const name = sailor ? sailor.name : (team ? team.name : `Unknown(${r.sailorId})`);
    console.log(`  - sailorId=${r.sailorId} (${name}): position=${r.position}, points=${r.points}, code=${r.code}`);
  });
  if (results.length > 3) {
    console.log(`  ... 还有 ${results.length - 3} 条`);
  }
});

// 问题分析
console.log('\n=== 发现的问题 ===\n');
console.log('1. 有两组raceNumber重复的比赛：');
console.log('   - Races 26-30: 2026-06-15 (completed)');
console.log('   - Races 31-35: 2026-05-16 (scheduled, 但有成绩数据)');
console.log('\n2. Races 31-35状态是"scheduled"但实际有成绩，这会导致逻辑混乱');
console.log('\n3. sailorId的含义不清：');
const uniqueSailorIds = [...new Set(j70results.map(r => r.sailorId))];
console.log(`   - J70成绩中共有 ${uniqueSailorIds.length} 个不同的sailorId`);
console.log(`   - IDs: ${uniqueSailorIds.sort((a,b)=>a-b).join(', ')}`);

// 检查这些ID是sailor还是team
console.log('\n=== sailorId身份检查 ===\n');
uniqueSailorIds.slice(0, 5).forEach(id => {
  const sailor = data.sailors.find(s => s.id === id);
  const team = data.teams.find(t => t.id === id);
  console.log(`ID ${id}:`);
  console.log(`  - 是sailor? ${sailor ? '是 ('+sailor.name+')' : '否'}`);
  console.log(`  - 是team? ${team ? '是 ('+team.name+')' : '否'}`);
});
