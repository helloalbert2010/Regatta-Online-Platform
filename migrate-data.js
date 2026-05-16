/**
 * 数据迁移脚本 - 从旧的数据模型迁移到新的数据模型
 *
 * 旧模型：
 * - sailors 包含个人水手和船队（通过sailorType区分）
 * - eventSailors 用于赛事登记
 *
 * 新模型：
 * - sailors 只包含个人水手
 * - teams 包含船队（队名+俱乐部）
 * - teamMembers 包含船队成员关联
 * - eventRegistrations 用于赛事登记（支持个人和船队）
 * - events.divisions 变为对象数组 {name, type}
 */

const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

function migrateData() {
    console.log('开始数据迁移...');

    // 读取当前数据
    const rawData = fs.readFileSync(DATA_FILE, 'utf8');
    const data = JSON.parse(rawData);

    // 如果已经是新格式，跳过
    if (data.teams && data.teamMembers && data.eventRegistrations) {
        console.log('数据已是新格式，无需迁移');
        return;
    }

    // 初始化新数据结构
    data.teams = [];
    data.teamMembers = [];
    data.eventRegistrations = [];

    // 步骤1: 将sailorType='team'的水手迁移到teams表
    const teamSailors = data.sailors.filter(s => s.sailorType === 'team');
    const sailorIdToTeamId = {};

    teamSailors.forEach(sailor => {
        const newTeam = {
            id: sailor.id,
            name: sailor.name,
            club: sailor.club || ''
        };
        data.teams.push(newTeam);
        sailorIdToTeamId[sailor.id] = sailor.id;
    });

    // 步骤2: 移除sailorType='team'的水手
    data.sailors = data.sailors.filter(s => s.sailorType !== 'team');

    // 步骤3: 为每个水手移除sailorType字段
    data.sailors.forEach(sailor => {
        delete sailor.sailorType;
    });

    // 步骤4: 更新events的divisions为新格式
    if (data.events && data.events.length > 0) {
        data.events.forEach(event => {
            if (event.divisions && Array.isArray(event.divisions)) {
                // 默认所有级别都是个人级别
                // 如果某个级别是船队级别，需要手动指定
                event.divisions = event.divisions.map(div => {
                    if (typeof div === 'string') {
                        // 这里需要根据实际情况判断是个人还是船队级别
                        // 常见的船队级别：J70, J80, J105, 龙骨船等
                        const teamDivisions = ['J70', 'J80', 'J105', '龙骨船', '船队'];
                        const isTeamDivision = teamDivisions.some(td =>
                            div.toLowerCase().includes(td.toLowerCase())
                        );

                        return {
                            name: div,
                            type: isTeamDivision ? 'team' : 'individual'
                        };
                    }
                    return div;
                });
            }
        });
    }

    // 步骤5: 转换eventSailors为eventRegistrations
    if (data.eventSailors && data.eventSailors.length > 0) {
        data.eventSailors.forEach(es => {
            const event = data.events.find(e => e.id === es.eventId);
            if (!event) return;

            const divisionObj = event.divisions.find(d => d.name === es.division);
            if (!divisionObj) return;

            const registration = {
                id: es.id,
                eventId: es.eventId,
                division: es.division,
                type: divisionObj.type
            };

            if (divisionObj.type === 'individual') {
                registration.sailorId = es.sailorId;
            } else {
                // 如果是船队级别，sailorId实际对应teamId
                registration.teamId = es.sailorId;
            }

            data.eventRegistrations.push(registration);
        });

        // 保留旧的eventSailors作为备份
        // delete data.eventSailors;
    }

    // 步骤6: 更新results表中的sailorId引用
    // 对于船队级别的比赛，sailorId实际存储的是teamId
    // 这个需要保持不变，因为standings API已经处理了这种情况

    // 保存迁移后的数据
    const backupFile = DATA_FILE + '.backup.' + Date.now();
    fs.writeFileSync(backupFile, rawData);
    console.log(`原始数据已备份到: ${backupFile}`);

    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    console.log('数据迁移完成！');
    console.log(`迁移统计:`);
    console.log(`  - 个人水手: ${data.sailors.length}`);
    console.log(`  - 船队: ${data.teams.length}`);
    console.log(`  - 赛事登记: ${data.eventRegistrations.length}`);
}

// 执行迁移
try {
    migrateData();
} catch (error) {
    console.error('迁移失败:', error);
    process.exit(1);
}
