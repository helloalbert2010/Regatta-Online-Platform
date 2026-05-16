const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取数据
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

// 俱乐部列表
const clubs = [
    '深圳帆船俱乐部',
    '万航帆艇',
    '梅沙远航',
    '大梅沙帆船队',
    '南山帆船队',
    '深圳湾帆船俱乐部',
    '宝安帆船队',
    '龙岗航海会'
];

// 获取当前最大的水手ID
const maxId = data.sailors.length > 0 ? Math.max(...data.sailors.map(s => s.id)) : 0;

// 生成20个测试水手
const newSailors = [];
for (let i = 1; i <= 20; i++) {
    const sailorId = maxId + i;
    newSailors.push({
        id: sailorId,
        sailNumber: String(100 + sailorId).padStart(4, '0'),
        name: `测试水手${i}`,
        englishName: `Test${i}`,
        gender: i % 2 === 0 ? '男' : '女',
        club: clubs[Math.floor(Math.random() * clubs.length)]
    });
}

// 添加到数据中
data.sailors.push(...newSailors);

// 保存数据
fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

console.log(`✅ 成功添加 ${newSailors.length} 个测试水手！`);
console.log('水手列表：');
newSailors.forEach(s => {
    console.log(`  ${s.id}. ${s.sailNumber} - ${s.name} (${s.club})`);
});
