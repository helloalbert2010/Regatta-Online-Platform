const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取数据
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

// 移除所有races的status字段
if (data.races && Array.isArray(data.races)) {
    let modifiedCount = 0;
    data.races.forEach(race => {
        if (race.status) {
            delete race.status;
            modifiedCount++;
        }
    });
    console.log(`✅ 成功移除 ${modifiedCount} 个轮次的状态字段`);
} else {
    console.log('没有找到races数据');
}

// 保存数据
fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

console.log('数据已更新');
