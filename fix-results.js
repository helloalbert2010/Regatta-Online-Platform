const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取数据
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

console.log('=== 清理前的结果统计 ===');
console.log('总结果数:', data.results.length);

// 分析每个raceId的结果
console.log('\n=== 每个raceId的结果分布 ===');
const raceIds = [...new Set(data.results.map(r => r.raceId))].sort((a, b) => a - b);
raceIds.forEach(raceId => {
    const raceResults = data.results.filter(r => r.raceId === raceId);
    const race = data.races.find(r => r.id === raceId);
    console.log(`\nraceId ${raceId} (${race ? race.division : '未知'}): ${raceResults.length}条结果`);
    raceResults.slice(0, 5).forEach(r => {
        const sailor = data.sailors.find(s => s.id === r.sailorId);
        console.log(`  - sailorId ${r.sailorId} (${sailor ? sailor.name : '未知'}): position=${r.position}, points=${r.points}`);
    });
    if (raceResults.length > 5) {
        console.log(`  ... 还有 ${raceResults.length - 5} 条`);
    }
});

// 清理策略：
// 1. J70级别的比赛(raceId 1-3)应该只有sailorId 26-31
// 2. TOPPER5.3级别的比赛(raceId 4-6)应该只有sailorId 2, 3, 19-25
// 3. 删除sailorId 1, 4, 5（不在任何级别）的所有成绩

console.log('\n=== 开始清理 ===');

// J70级别的有效sailorId
const j70SailorIds = [26, 27, 28, 29, 30, 31];
// TOPPER5.3级别的有效sailorId
const topperSailorIds = [2, 3, 19, 20, 21, 22, 23, 24, 25];

// 清理J70比赛（raceId 1-3）
for (let raceId = 1; raceId <= 3; raceId++) {
    const raceResults = data.results.filter(r => r.raceId === raceId);
    console.log(`\n清理raceId ${raceId} (J70):`);

    // 删除不属于J70的水手成绩
    const toRemove = raceResults.filter(r => !j70SailorIds.includes(r.sailorId));
    toRemove.forEach(r => {
        const sailor = data.sailors.find(s => s.id === r.sailorId);
        console.log(`  删除: sailorId ${r.sailorId} (${sailor ? sailor.name : '未知'})`);
    });

    data.results = data.results.filter(r => {
        if (r.raceId === raceId) {
            return j70SailorIds.includes(r.sailorId);
        }
        return true;
    });
}

// 清理TOPPER5.3比赛（raceId 4-6）
for (let raceId = 4; raceId <= 6; raceId++) {
    const raceResults = data.results.filter(r => r.raceId === raceId);
    console.log(`\n清理raceId ${raceId} (TOPPER5.3):`);

    // 删除不属于TOPPER5.3的水手成绩
    const toRemove = raceResults.filter(r => !topperSailorIds.includes(r.sailorId));
    toRemove.forEach(r => {
        const sailor = data.sailors.find(s => s.id === r.sailorId);
        console.log(`  删除: sailorId ${r.sailorId} (${sailor ? sailor.name : '未知'})`);
    });

    data.results = data.results.filter(r => {
        if (r.raceId === raceId) {
            return topperSailorIds.includes(r.sailorId);
        }
        return true;
    });
}

// 删除不在任何级别的水手成绩（sailorId 1, 4, 5等）
console.log('\n删除不在任何级别的水手成绩:');
const orphanResults = data.results.filter(r => {
    const race = data.races.find(race => race.id === r.raceId);
    if (!race) return true;

    const sailorInEvent = data.eventSailors.find(es =>
        es.eventId === race.eventId && es.sailorId === r.sailorId
    );

    return !sailorInEvent;
});

orphanResults.forEach(r => {
    const sailor = data.sailors.find(s => s.id === r.sailorId);
    const race = data.races.find(race => race.id === r.raceId);
    console.log(`  删除: raceId ${r.raceId}, sailorId ${r.sailorId} (${sailor ? sailor.name : '未知'}, ${race ? race.division : '未知'})`);
});

data.results = data.results.filter(r => {
    const race = data.races.find(race => race.id === r.raceId);
    if (!race) return true;

    const sailorInEvent = data.eventSailors.find(es =>
        es.eventId === race.eventId && es.sailorId === r.sailorId
    );

    return sailorInEvent;
});

// 重新分配ID，确保没有重复
console.log('\n重新分配结果ID...');
let newId = 1;
data.results.forEach(r => {
    r.id = newId++;
});

console.log('\n=== 清理后的结果统计 ===');
console.log('总结果数:', data.results.length);

console.log('\n=== 每个raceId清理后的结果 ===');
raceIds.forEach(raceId => {
    const raceResults = data.results.filter(r => r.raceId === raceId);
    const race = data.races.find(r => r.id === raceId);
    console.log(`\nraceId ${raceId} (${race ? race.division : '未知'}): ${raceResults.length}条结果`);
    raceResults.forEach(r => {
        const sailor = data.sailors.find(s => s.id === r.sailorId);
        console.log(`  - sailorId ${r.sailorId} (${sailor ? sailor.name : '未知'}): position=${r.position}, points=${r.points}, code=${r.code}`);
    });
});

// 验证
console.log('\n=== 验证 ===');
let hasError = false;

// 检查J70比赛
for (let raceId = 1; raceId <= 3; raceId++) {
    const raceResults = data.results.filter(r => r.raceId === raceId);
    const invalidSailors = raceResults.filter(r => !j70SailorIds.includes(r.sailorId));
    if (invalidSailors.length > 0) {
        console.log(`❌ raceId ${raceId} (J70) 仍有非J70水手:`, invalidSailors.map(r => r.sailorId));
        hasError = true;
    }
}

// 检查TOPPER5.3比赛
for (let raceId = 4; raceId <= 6; raceId++) {
    const raceResults = data.results.filter(r => r.raceId === raceId);
    const invalidSailors = raceResults.filter(r => !topperSailorIds.includes(r.sailorId));
    if (invalidSailors.length > 0) {
        console.log(`❌ raceId ${raceId} (TOPPER5.3) 仍有非TOPPER水手:`, invalidSailors.map(r => r.sailorId));
        hasError = true;
    }
}

if (!hasError) {
    console.log('✓ 所有比赛的水手数据都正确了！');
}

// 保存清理后的数据
console.log('\n保存清理后的数据...');
fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
console.log('✓ 数据已保存到 data.json');

console.log('\n=== 完成 ===');
