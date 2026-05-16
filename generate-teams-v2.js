const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 俱乐部列表
const clubs = [
    { name: '深圳万航帆艇', code: 'VH' },
    { name: '深圳梅沙远航', code: 'MS' },
    { name: '深圳大梅沙帆船队', code: 'DMS' },
    { name: '深圳湾帆船俱乐部', code: 'SZB' },
    { name: '深圳龙岗航海会', code: 'LG' },
    { name: '深圳帆船俱乐部', code: 'SZ' },
    { name: '青岛帆船俱乐部', code: 'QD' }
];

// 生成帆号
function generateTeamSailNumber(club, index) {
    const num = String(index + 1).padStart(2, '0');
    return club.code + num;
}

// 随机打乱数组
function shuffleArray(arr) {
    const newArray = [];
    for (let i = 0; i < arr.length; i++) {
        newArray.push(arr[i]);
    }
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = newArray[i];
        newArray[i] = newArray[j];
        newArray[j] = temp;
    }
    return newArray;
}

// 生成船队
function generateTeams(data, teamCount) {
    const teams = [];
    const teamMembers = [];
    const sailors = data.sailors || [];
    const usedSailorIds = new Set();

    // 使用所有水手，不限制俱乐部
    let teamIdCounter = 1;
    if (data.teams && data.teams.length > 0) {
        teamIdCounter = Math.max(...data.teams.map(function(t) { return t.id; })) + 1;
    }

    let memberIdCounter = Date.now();
    if (data.teamMembers && data.teamMembers.length > 0) {
        memberIdCounter = Math.max(...data.teamMembers.map(function(m) {
            return m.id || 0;
        })) + 1;
    }

    let teamIndex = 0;
    let currentSailorIndex = 0;

    // 为每个俱乐部分配船队
    clubs.forEach(function(club, clubIdx) {
        if (teams.length >= teamCount) break;

        const teamName = club.name + (teamIndex + 1) + '队';
        const sailNumber = generateTeamSailNumber(club, teamIdx + 1);

        const team = {
            id: teamIdCounter++,
            name: teamName,
            club: club.name,
            sailNumber: sailNumber
        };

        teams.push(team);

        // 为船队分配成员（3-5名）
        const memberCount = Math.floor(Math.random() * 3) + 3;

        // 获取未使用的水手
        const availableSailors = sailors.filter(function(s) {
            return !usedSailorIds.has(s.id);
        });

        if (availableSailors.length >= memberCount) {
            // 优先选择该俱乐部的水手，不足则从其他俱乐部补充
            const clubSailors = availableSailors.filter(function(s) {
                return s.club === club.name;
            });

            const otherSailors = availableSailors.filter(function(s) {
                return s.club !== club.name;
            });

            let selected = [];

            // 先选俱乐部的水手
            selected = selected.concat(clubSailors.slice(0, Math.min(memberCount, clubSailors.length)));

            // 不够则从其他俱乐部补充
            if (selected.length < memberCount) {
                const needed = memberCount - selected.length;
                selected = selected.concat(otherSailors.slice(0, needed));
            }

            // 打乱顺序，第一个作为舵手
            selected = shuffleArray(selected);

            selected.slice(0, memberCount).forEach(function(sailor, idx) {
                const role = idx === 0 ? 'skipper' : 'member';

                teamMembers.push({
                    id: memberIdCounter++,
                    teamId: team.id,
                    sailorId: sailor.id,
                    role: role,
                    joinDate: new Date().toISOString().split('T')[0]
                });

                usedSailorIds.add(sailor.id);
            });
        }

        teamIndex++;

        if (teams.length >= teamCount) break;
    });

    return { teams: teams, teamMembers: teamMembers };
}

// 主函数
function main() {
    console.log('正在生成5个龙骨船队...\n');

    // 读取数据
    const rawData = fs.readFileSync(DATA_FILE, 'utf8');
    const data = JSON.parse(rawData);

    // 初始化数据结构
    if (!data.teams) data.teams = [];
    if (!data.teamMembers) data.teamMembers = [];

    // 清空旧的船队数据（重新生成）
    data.teams = [];
    data.teamMembers = [];

    // 检查水手数量
    if (data.sailors.length < 15) {
        console.log('❌ 错误: 水手数据不足');
        return;
    }

    // 生成船队
    const result = generateTeams(data, 5);

    if (result.teams.length === 0) {
        console.log('❌ 生成失败');
        return;
    }

    // 添加到数据中
    data.teams = result.teams;
    data.teamMembers = result.teamMembers;

    // 保存数据
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

    // 输出结果
    console.log('✅ 成功生成 ' + result.teams.length + ' 个龙骨船队！\n');
    console.log('船队列表：');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('ID   船队名称            俱乐部              帆号    成员数');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    result.teams.forEach(function(team) {
        const members = result.teamMembers.filter(function(tm) {
            return tm.teamId === team.id;
        });
        console.log(
            String(team.id).padEnd(4) + ' ' +
            team.name.padEnd(18) + ' ' +
            team.club.padEnd(18) + ' ' +
            team.sailNumber.padEnd(6) + ' ' +
            String(members.length).padEnd(4)
        );
    });

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n详细成员信息：');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    result.teams.forEach(function(team) {
        const members = result.teamMembers.filter(function(tm) {
            return tm.teamId === team.id;
        });
        console.log('\n【' + team.name + '】 (' + team.club + ')');
        console.log('  成员：');
        members.forEach(function(m) {
            const sailor = data.sailors.find(function(s) {
                return s.id === m.sailorId;
            });
            if (sailor) {
                const roleText = m.role === 'skipper' ? '舵手' : '队员';
                const clubInfo = sailor.club === team.club ? '' : ' (' + sailor.club + ')';
                console.log('    - ' + sailor.sailNumber + ' ' + sailor.name + clubInfo + ' (' + roleText + ')');
            }
        });
    });

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n📊 统计信息：');
    console.log('   总船队数：' + data.teams.length);
    console.log('   本次添加：' + result.teams.length);
    console.log('   总成员数：' + result.teamMembers.length);
    console.log('   已使用水手：' + result.teamMembers.length + ' 人');
    console.log('   剩余水手：' + (data.sailors.length - result.teamMembers.length) + ' 人');
}

// 执行
main();
