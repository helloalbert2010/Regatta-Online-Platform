const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取数据
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

console.log('=== 创建完整测试赛事 ===\n');

// 取消现有赛事的featured状态
data.events.forEach(e => {
    if (e.isFeatured) e.isFeatured = false;
});

// 创建新赛事
const newEvent = {
    id: data.events.length + 1,
    name: '2026 深圳帆船公开赛',
    venue: '深圳大梅沙国际帆船基地',
    startDate: '2026-06-15',
    endDate: '2026-06-18',
    status: 'ongoing',
    divisions: ['TOPPER5.3', 'ILCA 4', 'ILCA 6', 'J70'],
    isFeatured: true
};

data.events.push(newEvent);
console.log('✓ 创建赛事:', newEvent.name);
console.log('  级别:', newEvent.divisions.join(', '));

// 准备水手数据
const divisionsData = {
    'TOPPER5.3': {
        sailorIds: [2, 3, 19, 20, 21, 22, 23, 24, 25], // TOPPER水手
        raceCount: 5
    },
    'ILCA 4': {
        sailorIds: [1, 4, 5], // 个人水手
        raceCount: 5
    },
    'ILCA 6': {
        sailorIds: [2, 3, 19, 20], // 个人水手
        raceCount: 5
    },
    'J70': {
        sailorIds: [26, 27, 28, 29, 30, 31], // 船队
        raceCount: 5
    }
};

// 为每个级别添加参赛水手
console.log('\n添加参赛水手...');
Object.entries(divisionsData).forEach(([division, info]) => {
    info.sailorIds.forEach(sailorId => {
        data.eventSailors.push({
            id: Date.now() + Math.random(),
            eventId: newEvent.id,
            sailorId: sailorId,
            division: division
        });
    });
    console.log(`  ${division}: ${info.sailorIds.length}名水手`);
});

// 创建比赛轮次和成绩
console.log('\n创建比赛轮次和成绩...');
let nextRaceId = data.races.length > 0 ? Math.max(...data.races.map(r => r.id)) + 1 : 1;
let nextResultId = data.results.length > 0 ? Math.max(...data.results.map(r => r.id)) + 1 : 1;

// 生成单轮比赛成绩
function generateRaceResults(raceId, sailorIds) {
    const results = [];
    const shuffledSailors = [...sailorIds].sort(() => Math.random() - 0.5);

    // 决定完赛人数（70-90%）
    const finishCount = Math.floor(shuffledSailors.length * (0.7 + Math.random() * 0.2));
    const nonFinishCount = shuffledSailors.length - finishCount;

    // 完赛水手按名次排列
    for (let i = 0; i < finishCount; i++) {
        results.push({
            sailorId: shuffledSailors[i],
            position: i + 1,
            code: 'FIN',
            points: i + 1
        });
    }

    // 未完赛水手随机分配特殊代码
    const specialCodes = ['DSQ', 'DNF', 'DNS', 'DNC', 'RET', 'OCS'];
    for (let i = 0; i < nonFinishCount; i++) {
        const sailorId = shuffledSailors[finishCount + i];
        const code = specialCodes[Math.floor(Math.random() * specialCodes.length)];
        results.push({
            sailorId: sailorId,
            position: 0,
            code: code,
            points: finishCount + 1
        });
    }

    // 按sailorId排序
    return results.sort((a, b) => a.sailorId - b.sailorId);
}

// 为每个级别创建比赛轮次
Object.entries(divisionsData).forEach(([division, info]) => {
    console.log(`\n${division}级别:`);
    for (let raceNumber = 1; raceNumber <= info.raceCount; raceNumber++) {
        // 创建比赛
        const race = {
            id: nextRaceId++,
            eventId: newEvent.id,
            division: division,
            raceNumber: raceNumber,
            date: '2026-06-15',
            status: 'completed'
        };
        data.races.push(race);

        // 生成成绩
        const raceResults = generateRaceResults(race.id, info.sailorIds);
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

        console.log(`  轮次${raceNumber}: ${raceResults.length}条成绩`);
    }
});

// 统计
console.log('\n=== 生成统计 ===');
console.log(`赛事ID: ${newEvent.id}`);
console.log(`总比赛轮次: ${data.races.filter(r => r.eventId === newEvent.id).length}`);
console.log(`总成绩数: ${data.results.filter(r => {
    const race = data.races.find(race => race.id === r.raceId);
    return race && race.eventId === newEvent.id;
}).length}`);

// 统计特殊代码
console.log('\n=== 特殊代码统计 ===');
const codeCounts = {};
data.results.filter(r => {
    const race = data.races.find(race => race.id === r.raceId);
    return race && race.eventId === newEvent.id;
}).forEach(r => {
    codeCounts[r.code] = (codeCounts[r.code] || 0) + 1;
});
Object.entries(codeCounts).forEach(([code, count]) => {
    console.log(`${code}: ${count}次`);
});

// 保存数据
console.log('\n保存数据...');
fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
console.log('✓ 完整测试赛事已创建');

console.log('\n赛事详情:');
console.log('- 赛事名称:', newEvent.name);
console.log('- 比赛地点:', newEvent.venue);
console.log('- 比赛日期:', newEvent.startDate, '至', newEvent.endDate);
console.log('- 参赛级别:', newEvent.divisions.join(', '));
console.log('- 每个级别5轮比赛');
console.log('- 已设为热门赛事');
