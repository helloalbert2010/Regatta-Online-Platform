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
let lineNumber = 1;

lines.forEach(function(line) {
    const trimmed = line.trim();
    if (!trimmed) return; // 跳过空行

    // 移除行号和箭头符号
    let cleaned = trimmed.replace(/^\d+→/, '').trim();

    // 尝试分割中文名和英文名
    // 英文名通常在最后，可能是单个词或多个词
    // 中文名通常在前面

    // 匹配模式：寻找最后一个连续的英文部分作为英文名
    let chineseName = '';
    let englishName = '';

    // 检查是否包含英文字符
    const hasEnglish = /[a-zA-Z]/.test(cleaned);

    if (hasEnglish) {
        // 找到最后一个连续的英文序列
        const match = cleaned.match(/([a-zA-Z][a-zA-Z\s]*)$/);

        if (match) {
            englishName = match[1].trim();
            chineseName = cleaned.substring(0, match.index).trim();
        } else {
            // 如果没有匹配到，整个作为中文名
            chineseName = cleaned;
        }
    } else {
        // 纯中文，没有英文名
        chineseName = cleaned;
    }

    // 跳过无效数据
    if (!chineseName) {
        return;
    }

    // 如果没有英文名，用中文名拼音或者留空
    if (!englishName) {
        englishName = '';
    }

    // 生成帆号: OE + 编号（补齐到3位）
    const sailNumber = 'OE' + String(sailorId).padStart(3, '0');

    sailors.push({
        id: sailorId++,
        sailNumber: sailNumber,
        name: chineseName,
        englishName: englishName,
        gender: '',
        club: '梅沙远航'
    });
});

// 读取现有数据
const rawData = fs.readFileSync(DATA_FILE, 'utf8');
const data = JSON.parse(rawData);

// 清空旧的水手和船队数据
data.sailors = sailors;
data.teams = [];
data.teamMembers = [];

// 如果有eventSailors或eventRegistrations，也需要清空
if (data.eventSailors) {
    data.eventSailors = [];
}

if (data.eventRegistrations) {
    data.eventRegistrations = [];
}

// 保存数据
fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

console.log('成功导入0516高中的水手数据！\n');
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
console.log('\n已清空所有旧的船队数据');
console.log('已清空所有旧的赛事登记数据');
console.log('\n现在可以访问 http://localhost:3000/admin.html 查看导入的水手数据！');
