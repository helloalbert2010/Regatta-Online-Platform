const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取数据
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

// 重新分配所有race的ID
if (data.races && data.races.length > 0) {
    console.log('修复前的races:');
    data.races.forEach(r => {
        console.log(`  ID: ${r.id}, Division: ${r.division}, RaceNumber: ${r.raceNumber}`);
    });

    // 按原有顺序重新分配ID
    data.races.forEach((race, index) => {
        const oldId = race.id;
        const newId = index + 1;

        // 更新race的ID
        race.id = newId;

        // 更新results中对应的raceId
        data.results.forEach(result => {
            if (result.raceId === oldId) {
                result.raceId = newId;
            }
        });
    });

    console.log('\n修复后的races:');
    data.races.forEach(r => {
        console.log(`  ID: ${r.id}, Division: ${r.division}, RaceNumber: ${r.raceNumber}`);
    });

    // 保存数据
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

    console.log('\n✅ RaceID已修复！');
} else {
    console.log('没有races数据');
}
