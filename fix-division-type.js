const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取数据
const rawData = fs.readFileSync(DATA_FILE, 'utf8');
const data = JSON.parse(rawData);

// 修复赛事的级别类型
if (data.events && data.events.length > 0) {
    data.events.forEach(event => {
        if (event.divisions && Array.isArray(event.divisions)) {
            event.divisions.forEach(division => {
                // J70 是龙骨船，应该设置为 team 类型
                if (division.name === 'J70' && division.type === 'individual') {
                    division.type = 'team';
                    console.log(`已修复赛事 "${event.name}" 的 J70 级别类型: individual -> team`);
                }

                // TOPPER 是单人船
                if (division.name === 'TOPPER5.3' && division.type === 'team') {
                    division.type = 'individual';
                    console.log(`已修复赛事 "${event.name}" 的 TOPPER5.3 级别类型: team -> individual`);
                }

                // ILCA 4/6/7 是单人船
                if (division.name.startsWith('ILCA') && division.type === 'team') {
                    division.type = 'individual';
                    console.log(`已修复赛事 "${event.name}" 的 ${division.name} 级别类型: team -> individual`);
                }
            });
        }
    });

    // 保存数据
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

    console.log('\n修复完成！');
    console.log('\n当前赛事级别类型：');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    data.events.forEach(event => {
        console.log(`\n赛事：${event.name}`);
        if (event.divisions && event.divisions.length > 0) {
            event.divisions.forEach(division => {
                const typeText = division.type === 'individual' ? '单人船' : '龙骨船';
                console.log(`  - ${division.name} (${typeText})`);
            });
        }
    });

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
} else {
    console.log('没有找到赛事数据');
}
