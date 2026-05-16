const fs = require('fs');

// 读取数据文件
const data = JSON.parse(fs.readFileSync('./data.json', 'utf8'));

console.log('开始修复数据...\n');

// 修复1: 将所有比赛的eventId从2改为1
console.log('修复1: 修正比赛的eventId...');
let raceCount = 0;
data.races.forEach(race => {
  if (race.eventId === 2) {
    race.eventId = 1;
    raceCount++;
  }
});
console.log(`  已修复 ${raceCount} 个比赛的eventId\n`);

// 修复2: 统一评分规则格式（将旧格式改为新格式）
console.log('修复2: 统一评分规则格式...');
data.events.forEach(event => {
  event.divisions.forEach(division => {
    if (division.scoringRules && division.scoringRules.discardAfterRaces) {
      // 旧格式: discardAfterRaces, discardCount
      // 新格式: discardEveryXRaces, discardYRaces
      const oldAfter = division.scoringRules.discardAfterRaces;
      const oldCount = division.scoringRules.discardCount;

      division.scoringRules.discardEveryXRaces = oldAfter;
      division.scoringRules.discardYRaces = oldCount;

      delete division.scoringRules.discardAfterRaces;
      delete division.scoringRules.discardCount;

      console.log(`  赛事 "${event.name}" 的组别 "${division.name}" 评分规则已更新`);
    }
  });
});
console.log('  评分规则格式统一完成\n');

// 修复3: 清理重复的结果ID并重新分配
console.log('修复3: 清理重复的结果ID...');
const usedIds = new Set();
let newIdCounter = 186; // 从最大ID+1开始
let duplicateCount = 0;

data.results.forEach(result => {
  if (usedIds.has(result.id)) {
    // 发现重复ID，分配新ID
    duplicateCount++;
    result.id = newIdCounter++;
  }
  usedIds.add(result.id);
});

console.log(`  发现并修复了 ${duplicateCount} 个重复的结果ID`);
console.log(`  新的ID范围: 76 - ${newIdCounter - 1}\n`);

// 修复4: 删除废弃的eventSailors数组
console.log('修复4: 删除废弃的eventSailors数组...');
if (data.eventSailors) {
  delete data.eventSailors;
  console.log('  已删除 eventSailors 数组\n');
}

// 保存修复后的数据
console.log('保存修复后的数据...');
fs.writeFileSync('./data.json', JSON.stringify(data, null, 2), 'utf8');
console.log('数据已保存到 data.json\n');

console.log('=== 修复完成 ===');
console.log(`修复的统计数据:`);
console.log(`  - 修复比赛eventId: ${raceCount} 个`);
console.log(`  - 更新评分规则格式: 已完成`);
console.log(`  - 修复重复结果ID: ${duplicateCount} 个`);
console.log(`  - 删除废弃数组: eventSailors\n`);

console.log('接下来需要手动删除 nul 文件');
