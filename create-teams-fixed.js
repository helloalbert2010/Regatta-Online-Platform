const fs = require('fs');
const data = require('./data.json');

// 清空旧数据
data.teams = [];
data.teamMembers = [];

const sailors = data.sailors;
const teams = [];
const teamMembers = [];
let teamId = 1;
let memberId = Date.now();

// 打乱水手顺序
const shuffledSailors = sailors.slice().sort(() => Math.random() - 0.5);

// 创建5个船队，每个4名成员
const clubList = [
    { name: '深圳万航帆艇', code: 'VH' },
    { name: '深圳梅沙远航', code: 'MS' },
    { name: '深圳大梅沙帆船队', code: 'DMS' },
    { name: '深圳湾帆船俱乐部', code: 'SZB' },
    { name: '深圳龙岗航海会', code: 'LG' }
];

for (var i = 0; i < 5; i++) {
    var club = clubList[i];

    // 创建船队
    teams.push({
        id: teamId++,
        name: club.name + '1队',
        club: club.name
    });

    // 为该船队分配4名成员
    var startIndex = i * 4;
    for (var j = 0; j < 4; j++) {
        var sailor = shuffledSailors[startIndex + j];
        teamMembers.push({
            id: memberId++,
            teamId: i + 1,
            sailorId: sailor.id,
            role: j === 0 ? 'skipper' : 'member'
        });
    }
}

data.teams = teams;
data.teamMembers = teamMembers;

fs.writeFileSync('./data.json', JSON.stringify(data, null, 2));

console.log('✅ 成功生成5个龙骨船队，每个船队4名成员！\n');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('船队列表：');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

teams.forEach(function(t) {
    var ms = teamMembers.filter(function(m) {
        return m.teamId === t.id;
    });
    console.log('\n【' + t.name + '】(' + t.club + ') - ' + ms.length + '名成员');
    ms.forEach(function(m) {
        var sailor = sailors.find(function(s) {
            return s.id === m.sailorId;
        });
        if (sailor) {
            var role = m.role === 'skipper' ? '舵手' : '队员';
            console.log('  ' + sailor.sailNumber + ' ' + sailor.name + ' (' + sailor.club + ') - ' + role);
        }
    });
});

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('\n📊 统计：');
console.log('  总船队数：' + teams.length);
console.log('  总成员数：' + teamMembers.length);
console.log('  已用水手：' + teamMembers.length + '/20');
