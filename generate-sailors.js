const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 常见中国姓氏
const surnames = [
    '李', '王', '张', '刘', '陈', '杨', '黄', '赵', '吴', '周',
    '徐', '孙', '马', '朱', '胡', '郭', '何', '高', '林', '罗'
];

// 男性名字
const maleNames = [
    '明', '伟', '强', '磊', '洋', '勇', '军', '杰', '涛', '超',
    '建华', '国平', '志强', '海峰', '宇航', '博文', '子涵', '皓轩', '宇轩', '浩然'
];

// 女性名字
const femaleNames = [
    '芳', '娜', '敏', '静', '丽', '娟', '燕', '艳', '玲', '婷',
    '雪', '慧', '婷婷', '晓雯', '雨萱', '诗涵', '梓萱', '欣怡', '梦瑶', '雅琪'
];

// 真实的帆船俱乐部
const clubs = [
    '深圳万航帆艇',
    '深圳梅沙远航',
    '深圳大梅沙帆船队',
    '深圳南山帆船队',
    '深圳宝安帆船队',
    '深圳龙岗航海会',
    '深圳湾帆船俱乐部',
    '深圳帆船俱乐部',
    '广州南沙帆船队',
    '珠海帆船俱乐部',
    '厦门帆船俱乐部',
    '青岛帆船俱乐部'
];

// 生成随机帆号
function generateSailNumber(index) {
    return 'CHN' + String(index + 1).padStart(3, '0');
}

// 生成拼音（更完整）
function toPinyin(chinese) {
    const commonPinyin = {
        // 姓氏
        '李': 'Li', '王': 'Wang', '张': 'Zhang', '刘': 'Liu', '陈': 'Chen',
        '杨': 'Yang', '黄': 'Huang', '赵': 'Zhao', '吴': 'Wu', '周': 'Zhou',
        '徐': 'Xu', '孙': 'Sun', '马': 'Ma', '朱': 'Zhu', '胡': 'Hu',
        '郭': 'Guo', '何': 'He', '高': 'Gao', '林': 'Lin', '罗': 'Luo',
        // 名字 - 男
        '明': 'Ming', '伟': 'Wei', '强': 'Qiang', '磊': 'Lei', '洋': 'Yang',
        '勇': 'Yong', '军': 'Jun', '杰': 'Jie', '涛': 'Tao', '超': 'Chao',
        '建': 'Jian', '华': 'Hua', '国': 'Guo', '平': 'Ping', '志': 'Zhi',
        '海': 'Hai', '峰': 'Feng', '宇': 'Yu', '博': 'Bo', '文': 'Wen',
        '子': 'Zi', '涵': 'Han', '皓': 'Hao', '轩': 'Xuan', '然': 'Ran',
        '浩': 'Hao', '宇': 'Yu', '航': 'Hang', '博文': 'Bowen',
        // 名字 - 女
        '芳': 'Fang', '娜': 'Na', '敏': 'Min', '静': 'Jing', '丽': 'Li',
        '娟': 'Juan', '燕': 'Yan', '艳': 'Yan', '玲': 'Ling', '婷': 'Ting',
        '雪': 'Xue', '慧': 'Hui', '晓': 'Xiao', '雯': 'Wen', '雨': 'Yu',
        '萱': 'Xuan', '诗': 'Shi', '梓': 'Zi', '欣': 'Xin', '怡': 'Yi',
        '梦': 'Meng', '瑶': 'Yao', '雅': 'Ya', '琪': 'Qi'
    };
    return commonPinyin[chinese] || chinese;
}

// 生成完整拼音名字
function generateEnglishName(surname, name) {
    const surnamePinyin = toPinyin(surname);
    const namePinyin = name.split('').map(toPinyin).join('');
    return surnamePinyin + namePinyin;
}

// 随机选择数组元素
function randomChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

// 生成水手数据
function generateSailors(count = 20) {
    const sailors = [];
    const usedSailNumbers = new Set();

    for (let i = 0; i < count; i++) {
        const gender = Math.random() > 0.4 ? '男' : '女'; // 60%男，40%女
        const surname = randomChoice(surnames);
        const name = gender === '男' ? randomChoice(maleNames) : randomChoice(femaleNames);
        const fullName = surname + name;

        // 生成唯一帆号
        let sailNumber;
        do {
            sailNumber = generateSailNumber(i + 1);
        } while (usedSailNumbers.has(sailNumber));
        usedSailNumbers.add(sailNumber);

        sailors.push({
            id: i + 1,
            sailNumber: sailNumber,
            name: fullName,
            englishName: generateEnglishName(surname, name),
            gender: gender,
            club: randomChoice(clubs)
        });
    }

    return sailors;
}

// 主函数
function main() {
    console.log('正在生成20个测试水手数据...\n');

    // 生成水手数据
    const sailors = generateSailors(20);

    // 读取现有数据
    let data;
    try {
        const rawData = fs.readFileSync(DATA_FILE, 'utf8');
        data = JSON.parse(rawData);
    } catch (error) {
        console.log('创建新的数据文件...');
        data = {
            sailors: [],
            teams: [],
            teamMembers: [],
            events: [],
            eventRegistrations: [],
            races: [],
            results: []
        };
    }

    // 添加水手到数据中
    const maxId = data.sailors.length > 0 ? Math.max(...data.sailors.map(s => s.id)) : 0;
    sailors.forEach((sailor, index) => {
        sailor.id = maxId + index + 1;
    });

    data.sailors = [...data.sailors, ...sailors];

    // 保存数据
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

    // 输出结果
    console.log('✅ 成功生成并添加了 20 个水手数据！\n');
    console.log('水手列表：');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('ID   帆号      姓名         英文名              性别  俱乐部');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    sailors.forEach(s => {
        console.log(
            String(s.id).padEnd(4) + ' ' +
            s.sailNumber.padEnd(10) + ' ' +
            s.name.padEnd(10) + ' ' +
            s.englishName.padEnd(18) + ' ' +
            s.gender.padEnd(4) + '  ' +
            s.club
        );
    });
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`\n📊 统计信息：`);
    console.log(`   总水手数：${data.sailors.length}`);
    console.log(`   本次添加：${sailors.length}`);
    console.log(`   男性水手：${sailors.filter(s => s.gender === '男').length}`);
    console.log(`   女性水手：${sailors.filter(s => s.gender === '女').length}`);
}

// 执行
main();
