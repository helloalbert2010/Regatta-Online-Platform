const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 读取现有数据
const rawData = fs.readFileSync(DATA_FILE, 'utf8');
const data = JSON.parse(rawData);

// 获取所有水手
const sailors = data.sailors;

if (sailors.length < 50) {
    console.log('错误：水手数量不足，至少需要50个水手来创建10个队（每队5人）');
    console.log('当前水手数量：' + sailors.length);
    process.exit(1);
}

// 随机打乱水手数组（Fisher-Yates洗牌算法）
function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// 打乱水手顺序
const shuffledSailors = shuffleArray(sailors);

// 船队名称前缀
const teamPrefixes = [
    '乘风', '破浪', '扬帆', '远航', '领航',
    '海鸥', '鲨鱼', '海豚', '蓝鲸', '闪电'
];

// 创建船队和成员
const teams = [];
const teamMembers = [];
let teamId = 1;
let memberId = 1;

// 取前50个水手，分成10个队，每队5人
for (let i = 0; i < 10; i++) {
    const teamName = teamPrefixes[i] + '队';
    teams.push({
        id: teamId,
        name: teamName,
        club: '梅沙远航'
    });

    // 为每个队分配5个水手
    for (let j = 0; j < 5; j++) {
        const sailorIndex = i * 5 + j;
        const sailor = shuffledSailors[sailorIndex];

        teamMembers.push({
            id: memberId++,
            teamId: teamId,
            sailorId: sailor.id,
            role: j === 0 ? '队长' : '队员'
        });
    }

    teamId++;
}

// 保存数据
data.teams = teams;
data.teamMembers = teamMembers;

fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

console.log('成功创建10个随机船队！\n');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('船队统计：');
console.log('   总船队数：' + teams.length);
console.log('   每队人数：5');
console.log('   总队员数：' + teamMembers.length);
console.log('   俱乐部：梅沙远航');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

console.log('\n船队名单：');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

teams.forEach(function(team) {
    console.log('\n' + team.name + ' (ID: ' + team.id + ')');
    console.log('─────────────────────────────────────────────────────────────────');

    // 获取该队的成员
    const members = teamMembers.filter(function(m) {
        return m.teamId === team.id;
    });

    members.forEach(function(member) {
        const sailor = sailors.find(function(s) {
            return s.id === member.sailorId;
        });
        if (sailor) {
            console.log(
                '  ' + member.role + '：' +
                sailor.name + ' ' +
                sailor.englishName + ' ' +
                '(' + sailor.sailNumber + ')'
            );
        }
    });
});

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('\n现在可以访问 http://localhost:3000/admin.html 查看创建的船队！');
