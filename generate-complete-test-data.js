const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取数据
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

// J70级别的sailorId
const j70SailorIds = [26, 27, 28, 29, 30, 31];
// TOPPER5.3级别的sailorId
const topperSailorIds = [2, 3, 19, 20, 21, 22, 23, 24, 25];

// 生成单轮比赛成绩
function generateRaceResults(raceId, sailorIds) {
    const results = [];
    const finishers = [];

    // 随机打乱水手顺序
    const shuffledSailors = [...sailorIds].sort(() => Math.random() - 0.5);

    // 决定有多少人完赛（至少70%完赛，确保有足够多的正常完赛）
    const finishCount = Math.floor(shuffledSailors.length * (0.7 + Math.random() * 0.3));
    const nonFinishCount = shuffledSailors.length - finishCount;

    // 完赛水手按名次排列
    for (let i = 0; i < finishCount; i++) {
        finishers.push({
            sailorId: shuffledSailors[i],
            position: i + 1,
            code: 'FIN',
            points: i + 1
        });
    }

    // 未完赛水手随机分配特殊代码
    const specialCodes = ['DSQ', 'DNF', 'DNS', 'DNC', 'RET', 'OCS'];
    const nonFinishers = [];
    for (let i = 0; i < nonFinishCount; i++) {
        const sailorId = shuffledSailors[finishCount + i];
        const code = specialCodes[Math.floor(Math.random() * specialCodes.length)];
        nonFinishers.push({
            sailorId: sailorId,
            position: 0,
            code: code,
            points: finishCount + 1
        });
    }

    // 合并并按sailorId排序
    return [...finishers, ...nonFinishers].sort((a, b) => a.sailorId - b.sailorId);
}

// 清空现有数据并重新生成
console.log('=== 生成完整测试数据 ===\n');

// 保留sailors和events，清空races、eventSailors、results
data.races = [];
data.results = [];

// 下一个可用的ID
let nextResultId = 1;
let nextRaceId = 1;

// 获取赛事ID
const eventId = data.events[0].id;

// 为J70生成5轮比赛
console.log('生成J70级别5轮比赛:');
for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    // 创建比赛
    const race = {
        id: nextRaceId++,
        eventId: eventId,
        division: 'J70',
        raceNumber: raceNumber,
        date: '2026-05-15',
        status: 'completed'
    };
    data.races.push(race);

    // 生成成绩
    const raceResults = generateRaceResults(race.id, j70SailorIds);

    console.log(`  轮次${raceNumber}: ${raceResults.length}条成绩`);
    raceResults.forEach(result => {
        data.results.push({
            id: nextResultId++,
            raceId: race.id,
            sailorId: result.sailorId,
            position: result.position,
            code: result.code,
            points: result.points
        });
    });
}

// 为TOPPER5.3生成5轮比赛
console.log('\n生成TOPPER5.3级别5轮比赛:');
for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    // 创建比赛
    const race = {
        id: nextRaceId++,
        eventId: eventId,
        division: 'TOPPER5.3',
        raceNumber: raceNumber,
        date: '2026-05-15',
        status: 'completed'
    };
    data.races.push(race);

    // 生成成绩
    const raceResults = generateRaceResults(race.id, topperSailorIds);

    console.log(`  轮次${raceNumber}: ${raceResults.length}条成绩`);
    raceResults.forEach(result => {
        data.results.push({
            id: nextResultId++,
            raceId: race.id,
            sailorId: result.sailorId,
            position: result.position,
            code: result.code,
            points: result.points
        });
    });
}

// 统计
console.log('\n=== 生成统计 ===');
console.log(`总比赛数: ${data.races.length}`);
console.log(`J70比赛: ${data.races.filter(r => r.division === 'J70').length}轮`);
console.log(`TOPPER5.3比赛: ${data.races.filter(r => r.division === 'TOPPER5.3').length}轮`);
console.log(`总成绩数: ${data.results.length}`);

// 统计特殊代码出现次数
console.log('\n=== 特殊代码统计 ===');
const codeCounts = {};
data.results.forEach(r => {
    codeCounts[r.code] = (codeCounts[r.code] || 0) + 1;
});
Object.entries(codeCounts).forEach(([code, count]) => {
    console.log(`${code}: ${count}次`);
});

// 保存数据
console.log('\n保存数据...');
fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
console.log('✓ 完整测试数据已生成');

console.log('\n现在可以在后台看到：');
console.log('1. 轮次管理: 10轮比赛（J70的5轮 + TOPPER5.3的5轮）');
console.log('2. 每轮比赛都有完整的成绩数据');
console.log('3. 包含DSQ/DNF/DNS等特殊代码');
