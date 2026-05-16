const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取数据
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

// 船队的sailorId（梅沙远航1、2队，万航帆艇1、2队，广州南沙1、2队）
const teamSailorIds = [26, 27, 28, 29, 30, 31];

console.log('=== 更新水手类型 ===\n');

let teamCount = 0;
let individualCount = 0;

data.sailors.forEach(sailor => {
    if (teamSailorIds.includes(sailor.id)) {
        sailor.sailorType = 'team';
        teamCount++;
        console.log(`✓ ${sailor.name} (${sailor.englishName}) -> 船队`);
    } else {
        sailor.sailorType = 'individual';
        individualCount++;
    }
});

console.log(`\n更新统计:`);
console.log(`  船队: ${teamCount}人`);
console.log(`  个人水手: ${individualCount}人`);

// 保存数据
console.log('\n保存数据...');
fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
console.log('✓ 水手类型已更新');
