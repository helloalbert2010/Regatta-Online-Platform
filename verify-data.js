const data = require('./data.json');

console.log('=== J70级别成绩验证 ===');
[1,2,3].forEach(rid => {
    const r = data.races.find(race => race.id === rid);
    const results = data.results.filter(res => res.raceId === rid);
    console.log(`\nRace ${rid} (${r.division}): ${results.length}条成绩`);
    results.forEach(res => {
        const s = data.sailors.find(s => s.id === res.sailorId);
        console.log(`  sailorId ${res.sailorId} - ${s.name}`);
    });
});

console.log('\n=== TOPPER5.3级别成绩验证 ===');
[4,5,6].forEach(rid => {
    const r = data.races.find(race => race.id === rid);
    const results = data.results.filter(res => res.raceId === rid);
    console.log(`\nRace ${rid} (${r.division}): ${results.length}条成绩`);
    if (results.length === 0) {
        console.log('  (暂无成绩)');
    } else {
        results.forEach(res => {
            const s = data.sailors.find(s => s.id === res.sailorId);
            console.log(`  sailorId ${res.sailorId} - ${s.name}`);
        });
    }
});

console.log('\n=== 统计信息 ===');
const j70Results = data.results.filter(r => {
    const race = data.races.find(race => race.id === r.raceId);
    return race && race.division === 'J70';
});
const topperResults = data.results.filter(r => {
    const race = data.races.find(race => race.id === r.raceId);
    return race && race.division === 'TOPPER5.3';
});
console.log(`J70总成绩数: ${j70Results.length}`);
console.log(`TOPPER5.3总成绩数: ${topperResults.length}`);
