const fs = require('fs');
const data = JSON.parse(fs.readFileSync('./data.json', 'utf8'));

console.log('为teams添加帆号属性...\n');

// 为每个team添加sailNumber（如果还没有的话）
const defaultSailNumbers = [
  'CHN001', 'CHN002', 'CHN003', 'CHN004', 'CHN005',
  'CHN006', 'CHN007', 'CHN008', 'CHN009', 'CHN010'
];

let updatedCount = 0;
data.teams.forEach((team, index) => {
  if (!team.sailNumber) {
    team.sailNumber = defaultSailNumbers[index] || `CHN${String(index + 1).padStart(3, '0')}`;
    updatedCount++;
    console.log(`Team ${team.id} (${team.name}): 添加帆号 ${team.sailNumber}`);
  }
});

// 保存数据
fs.writeFileSync('./data.json', JSON.stringify(data, null, 2), 'utf8');

console.log(`\n完成！更新了 ${updatedCount} 个teams的帆号`);
