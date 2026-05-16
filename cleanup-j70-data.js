const fs = require('fs');
const data = JSON.parse(fs.readFileSync('./data.json', 'utf8'));

console.log('开始清理J70数据...\n');

// 1. 删除旧的J70比赛（26-30）及其成绩
console.log('1. 删除旧的J70比赛和成绩...');
const oldRaceIds = [26, 27, 28, 29, 30];

// 删除旧比赛
const oldRacesCount = data.races.filter(r => oldRaceIds.includes(r.id)).length;
data.races = data.races.filter(r => !oldRaceIds.includes(r.id));
console.log(`   删除了 ${oldRacesCount} 个旧比赛`);

// 删除旧成绩
const oldResultsCount = data.results.filter(r => oldRaceIds.includes(r.raceId)).length;
data.results = data.results.filter(r => !oldRaceIds.includes(r.raceId));
console.log(`   删除了 ${oldResultsCount} 条旧成绩`);

// 2. 更新新比赛（31-35）的状态为completed
console.log('\n2. 更新J70比赛状态...');
const newRaceIds = [31, 32, 33, 34, 35];
let updatedCount = 0;
data.races.forEach(race => {
  if (newRaceIds.includes(race.id)) {
    race.status = 'completed';
    // 移除scoringRules（使用赛事级别的）
    delete race.scoringRules;
    updatedCount++;
  }
});
console.log(`   更新了 ${updatedCount} 个比赛的状态为completed`);

// 3. 清理J70 results，确保只包含team相关的成绩
console.log('\n3. 清理J70成绩数据...');
// J70是team组别，但results中的sailorId指向的是teams
// 根据teamMembers，我们需要找出哪些sailor属于J70组别的teams

// 获取J70组别的team登记
const j70Registrations = data.eventRegistrations.filter(er => er.eventId == 1 && er.division === 'J70' && er.type === 'team');
console.log(`   J70组别有 ${j70Registrations.length} 个team登记:`);
j70Registrations.forEach(reg => {
  const team = data.teams.find(t => t.id === reg.teamId);
  if (team) {
    console.log(`     - Team ID ${reg.teamId}: ${team.name}`);
  }
});

const registeredTeamIds = j70Registrations.map(r => r.teamId);

// 只保留registered teams的成绩，并且sailorId应该指向teamId
let j70ResultCount = 0;
let removedCount = 0;
const cleanedResults = [];

data.results.forEach(result => {
  if (newRaceIds.includes(result.raceId)) {
    j70ResultCount++;
    // J70成绩：sailorId应该对应teamId
    if (registeredTeamIds.includes(result.sailorId)) {
      // 验证这个ID确实是teamId
      const team = data.teams.find(t => t.id === result.sailorId);
      if (team) {
        cleanedResults.push(result);
      } else {
        removedCount++;
        console.log(`   警告: sailorId ${result.sailorId} 不是有效的teamId，已移除`);
      }
    } else {
      removedCount++;
      console.log(`   移除: sailorId ${result.sailorId} 不在J70登记的teams中`);
    }
  } else {
    // 非J70比赛的成绩保留
    cleanedResults.push(result);
  }
});

data.results = cleanedResults;
console.log(`   J70成绩原总数: ${j70ResultCount}`);
console.log(`   保留有效成绩: ${j70ResultCount - removedCount}`);
console.log(`   移除无效成绩: ${removedCount}`);

// 4. 检查清理后的J70 results
console.log('\n4. 清理后的J70成绩分布:');
const finalJ70Results = data.results.filter(r => newRaceIds.includes(r.raceId));
const byRace = {};
finalJ70Results.forEach(r => {
  if (!byRace[r.raceId]) byRace[r.raceId] = [];
  byRace[r.raceId].push(r);
});

Object.keys(byRace).sort((a,b)=>a-b).forEach(raceId => {
  const results = byRace[raceId];
  console.log(`   Race ${raceId}: ${results.length} 条成绩`);
  results.forEach(r => {
    const team = data.teams.find(t => t.id === r.sailorId);
    console.log(`     - Team ${r.sailorId} (${team ? team.name : 'Unknown'}): ${r.points}分`);
  });
});

// 保存数据
console.log('\n保存修复后的数据...');
fs.writeFileSync('./data.json', JSON.stringify(data, null, 2), 'utf8');

console.log('\n=== 清理完成 ===');
console.log('统计数据:');
console.log(`  - 删除旧比赛: ${oldRacesCount} 个`);
console.log(`  - 删除旧成绩: ${oldResultsCount} 条`);
console.log(`  - 更新比赛状态: ${updatedCount} 个`);
console.log(`  - 清理无效J70成绩: ${removedCount} 条`);
console.log(`  - 剩余有效J70成绩: ${finalJ70Results.length} 条`);
