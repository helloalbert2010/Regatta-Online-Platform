const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');
const SAILOR_FILE = path.join(__dirname, '0516高中.txt');

// 读取文件内容
const content = fs.readFileSync(SAILOR_FILE, 'utf8');
const lines = content.split('\n');

// 解析水手数据
const sailors = [];
let sailorId = 1;

lines.forEach(function(line) {
    const trimmed = line.trim();
    if (!trimmed) return; // 跳过空行

    // 解析格式: 编号 中文名 英文名
    // 例如: "1→王豪 Jeff"
    const match = trimmed.match(/^(\d+)[\s→]+([^\s]+?[\s]+(.+)$/);

    if (match) {
        const number = match[1];
        const chineseName = match[2].trim();
        const englishName = match[3].trim();

        // 跳过没有英文名的行
        if (!englishName || chineseName === '→' || englishName === '→') {
            return;
        }

        // 生成帆号: OE + 编号（补齐到3位）
        const sailNumber = 'OE' + String(number).padStart(3, '0');

        sailors.push({
            id: sailorId++,
            sailNumber: sailNumber,
            name: chineseName,
            englishName: englishName,
            gender: '', // 不指定性别
            club: '梅沙远航'
        });
    }
});

// 读取现有数据
const rawData = fs.readFileSync(DATA_FILE, 'utf8');
const data = JSON.parse(rawData);

// 清空旧的水手和船队数据
data.sailors = sailors;
data.teams = [];
data.teamMembers = [];

// 如果有eventSailors或eventRegistrations，也需要清空（因为引用的是旧的水手ID）
if (data.eventSailors) {
    data.eventSailors = [];
}

if (data.eventRegistrations) {
    data.eventRegistrations = [];
}

// 保存数据
fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

console.log('✅ 成功导入0516高中的水手数据！\n');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('导入统计：');
console.log('   总水手数：' + sailors.length);
console.log('   帆号格式：OE001 - OE' + String(sailors.length).padStart(3, '0'));
console.log('   俱乐部：梅沙远航');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

// 显示前10个水手作为示例
console.log('\n前10个水手示例：');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('ID   帆号      中文名        英文名            俱乐部');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

sailors.slice(0, 10).forEach(function(s) {
    console.log(
        String(s.id).padEnd(4) + ' ' +
        s.sailNumber.padEnd(8) + ' ' +
        s.name.padEnd(12) + ' ' +
        s.englishName.padEnd(16) + ' ' +
        s.club
    );
});

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('\n✅ 已清空所有旧的船队数据');
console.log('✅ 已清空所有旧的赛事登记数据（因为引用的是旧的水手ID）');
console.log('\n现在可以访问 http://localhost:3000/admin.html 查看导入的水手数据！');
