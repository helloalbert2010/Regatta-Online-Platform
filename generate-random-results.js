const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取数据
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

// J70级别的sailorId
const j70SailorIds = [26, 27, 28, 29, 30, 31];
// TOPPER5.3级别的sailorId
const topperSailorIds = [2, 3, 19, 20, 21, 22, 23, 24, 25];

// 特殊代码及其积分规则
const specialCodes = [
    { code: 'DSQ', pointsMultiplier: 1 }, // 取消资格：完赛人数+1
    { code: 'DNF', pointsMultiplier: 1 }, // 未完成：完赛人数+1
    { code: 'DNS', pointsMultiplier: 1 }, // 未起航：完赛人数+1
    { code: 'DNC', pointsMultiplier: 1 }, // 未参赛：完赛人数+1
    { code: 'RET', pointsMultiplier: 1 }, // 退赛：完赛人数+1
    { code: 'OCS', pointsMultiplier: 1 }  // 起航违例：完赛人数+1
];

// 生成单轮比赛成绩
function generateRaceResults(raceId, sailorIds) {
    const results = [];
    const finishers = [];
    const nonFinishers = [];

    // 随机打乱水手顺序
    const shuffledSailors = [...sailorIds].sort(() => Math.random() - 0.5);

    // 决定有多少人完赛（至少60%完赛）
    const finishCount = Math.floor(shuffledSailors.length * (0.6 + Math.random() * 0.4));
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
    for (let i = 0; i < nonFinishCount; i++) {
        const sailorId = shuffledSailors[finishCount + i];
        const specialCode = specialCodes[Math.floor(Math.random() * specialCodes.length)];
        nonFinishers.push({
            sailorId: sailorId,
            position: 0,
            code: specialCode.code,
            points: finishCount + 1 // 所有未完赛都是完赛人数+1分
        });
    }

    // 合并并按sailorId排序
    return [...finishers, ...nonFinishers].sort((a, b) => a.sailorId - b.sailorId);
}

// 清空现有成绩
console.log('=== 清空现有成绩 ===');
console.log('清空前成绩数:', data.results.length);
data.results = [];
data.races = [];

// 下一个可用的ID
let nextResultId = 1;
let nextRaceId = 1;

// 为J70生成5轮比赛
console.log('\n=== 生成J70级别5轮比赛 ===');
const eventId = 1;

for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    // 创建比赛
    const race = {
        id: nextRaceId++,
        eventId: eventId,
        division: 'J70',
        raceNumber: raceNumber,
        date: '2026-05-15'
    };
    data.races.push(race);

    // 生成成绩
    const raceResults = generateRaceResults(race.id, j70SailorIds);

    console.log(`\nRace ${race.id} (J70轮次${raceNumber}):`);
    raceResults.forEach(result => {
        const sailor = data.sailors.find(s => s.id === result.sailorId);
        const resultRecord = {
            id: nextResultId++,
            raceId: race.id,
            sailorId: result.sailorId,
            position: result.position,
            code: result.code,
            points: result.points
        };
        data.results.push(resultRecord);

        const status = result.code === 'FIN' ? `第${result.position}名` : result.code;
        console.log(`  ${sailor.name} (${sailor.englishName}): ${status}, ${result.points}分`);
    });
}

// 为TOPPER5.3生成5轮比赛
console.log('\n=== 生成TOPPER5.3级别5轮比赛 ===');

for (let raceNumber = 1; raceNumber <= 5; raceNumber++) {
    // 创建比赛
    const race = {
        id: nextRaceId++,
        eventId: eventId,
        division: 'TOPPER5.3',
        raceNumber: raceNumber,
        date: '2026-05-15'
    };
    data.races.push(race);

    // 生成成绩
    const raceResults = generateRaceResults(race.id, topperSailorIds);

    console.log(`\nRace ${race.id} (TOPPER5.3轮次${raceNumber}):`);
    raceResults.forEach(result => {
        const sailor = data.sailors.find(s => s.id === result.sailorId);
        const resultRecord = {
            id: nextResultId++,
            raceId: race.id,
            sailorId: result.sailorId,
            position: result.position,
            code: result.code,
            points: result.points
        };
        data.results.push(resultRecord);

        const status = result.code === 'FIN' ? `第${result.position}名` : result.code;
        console.log(`  ${sailor.name} (${sailor.englishName}): ${status}, ${result.points}分`);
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
console.log('✓ 数据已保存到 data.json');

console.log('\n=== 完成 ===');
