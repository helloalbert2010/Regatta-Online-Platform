const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

// 俱乐部列表
const clubs = [
    { name: '深圳万航帆艇', code: 'VH' },
    { name: '深圳梅沙远航', code: 'MS' },
    { name: '深圳大梅沙帆船队', code: 'DMS' },
    { name: '深圳南山帆船队', code: 'NS' },
    { name: '深圳宝安帆船队', code: 'BA' },
    { name: '深圳湾帆船俱乐部', code: 'SZB' },
    { name: '广州南沙帆船队', code: 'GZ' },
    { name: '珠海帆船俱乐部', code: 'ZH' }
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

    // 随机选择俱乐部
    const selectedClubs = shuffleArray(clubs).slice(0, Math.min(teamCount, clubs.length));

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

    selectedClubs.forEach(function(club) {
        // 每个俱乐部生成1-2个船队
        const teamsForThisClub = Math.random() > 0.5 ? 2 : 1;

        for (let i = 0; i < teamsForThisClub && teams.length < teamCount; i++) {
            const teamName = club.name + (i + 1) + '队';
            const sailNumber = generateTeamSailNumber(club, teamIndex + 1);

            const team = {
                id: teamIdCounter++,
                name: teamName,
                club: club.name,
                sailNumber: sailNumber
            };

            teams.push(team);

            // 为船队分配成员（3-5名）
            const memberCount = Math.floor(Math.random() * 3) + 3;

            // 筛选该俱乐部的可用水手
            const availableSailors = sailors.filter(function(s) {
                return s.club === club.name && !usedSailorIds.has(s.id);
            });

            if (availableSailors.length >= memberCount) {
                // 随机选择成员
                const shuffled = shuffleArray(availableSailors);
                const selectedSailors = shuffled.slice(0, memberCount);

                selectedSailors.forEach(function(sailor, idx) {
                    // 第一个成员设为舵手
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
        }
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
    data.teams = data.teams.concat(result.teams);
    data.teamMembers = data.teamMembers.concat(result.teamMembers);

    // 保存数据
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

    // 输出结果
    console.log('✅ 成功生成 ' + result.teams.length + ' 个龙骨船队！\n');
    console.log('船队列表：');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('ID   船队名称            俱乐部              成员数');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    result.teams.forEach(function(team) {
        const members = result.teamMembers.filter(function(tm) {
            return tm.teamId === team.id;
        });
        console.log(
            String(team.id).padEnd(4) + ' ' +
            team.name.padEnd(18) + ' ' +
            team.club.padEnd(18) + ' ' +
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
                console.log('    - ' + sailor.sailNumber + ' ' + sailor.name + ' (' + roleText + ')');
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
