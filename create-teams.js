const fs = require('fs');
const data = require('./data.json');

const teams = [];
const teamMembers = [];
const sailors = data.sailors;
let teamId = 1;
let memberId = Date.now();

// 创建5个船队
const clubList = [
    '深圳万航帆艇',
    '深圳梅沙远航',
    '深圳大梅沙帆船队',
    '深圳湾帆船俱乐部',
    '深圳龙岗航海会'
];

for (var i = 0; i < 5; i++) {
    var club = clubList[i];
    teams.push({
        id: teamId++,
        name: club + '1队',
        club: club
    });

    // 每个船队4名成员
    var memberCount = 4;
    var available = sailors.filter(function(s) {
        return !teamMembers.some(function(tm) {
            return tm.sailorId === s.id;
        });
    });

    var selected = available.slice(i * memberCount, (i + 1) * memberCount);

    for (var j = 0; j < selected.length; j++) {
        teamMembers.push({
            id: memberId++,
            teamId: i + 1,
            sailorId: selected[j].id,
            role: j === 0 ? 'skipper' : 'member'
        });
    }
}

data.teams = teams;
data.teamMembers = teamMembers;

fs.writeFileSync('./data.json', JSON.stringify(data, null, 2));

console.log('✅ 成功生成5个龙骨船队！\n');

teams.forEach(function(t) {
    var ms = teamMembers.filter(function(m) {
        return m.teamId === t.id;
    });
    console.log('【' + t.name + '】');
    console.log('  成员数：' + ms.length);
    ms.forEach(function(m) {
        var sailor = sailors.find(function(s) {
            return s.id === m.sailorId;
        });
        if (sailor) {
            var role = m.role === 'skipper' ? '舵手' : '队员';
            console.log('    - ' + sailor.sailNumber + ' ' + sailor.name + ' (' + role + ')');
        }
    });
    console.log('');
});
