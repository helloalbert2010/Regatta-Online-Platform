const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// 配置multer用于文件上传 - Hero背景图片
const heroStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, 'public', 'uploads', 'hero');
        // 确保目录存在
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // 使用时间戳和原始文件名
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'hero-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// 配置multer用于文件上传 - 赛事背景图片
const eventStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, 'public', 'uploads', 'events');
        // 确保目录存在
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // 使用时间戳和原始文件名
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'event-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// 文件过滤器
const imageFilter = function (req, file, cb) {
    // 只允许图片
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb(new Error('只允许上传图片文件 (JPEG, PNG, GIF, WebP)'));
    }
};

// Hero上传配置
const upload = multer({
    storage: heroStorage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 限制5MB
    },
    fileFilter: imageFilter
});

// 赛事背景图片上传配置
const uploadEvent = multer({
    storage: eventStorage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 限制5MB
    },
    fileFilter: imageFilter
});

// 配置multer用于文件上传 - 推文图片
const postStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, 'public', 'uploads', 'posts');
        // 确保目录存在
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // 使用时间戳和随机数
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'post-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// 推文图片上传配置
const uploadPost = multer({
    storage: postStorage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 限制5MB
    },
    fileFilter: imageFilter
});

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// 读取数据
function readData() {
    if (fs.existsSync(DATA_FILE)) {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    }
    return {
        sailors: [],
        events: [],
        races: [],
        results: [],
        posts: []
    };
}

// 保存数据
function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// 计算净成绩（剔除最差成绩）
// 计分规则：每X轮去除Y轮，例如每5轮去掉1轮
// 10轮就去掉2轮，15轮就去掉3轮
function calculateNetScore(races, scoringRules) {
    // 如果没有启用计分规则，返回总分
    if (!scoringRules || !scoringRules.enabled) {
        return {
            totalPoints: races.reduce((sum, r) => sum + (r.points || 0), 0),
            netPoints: races.reduce((sum, r) => sum + (r.points || 0), 0),
            discardedIndices: [],
            discardedRaceIds: []
        };
    }

    const { discardEveryXRaces, discardYRaces } = scoringRules;
    const completedRaces = races.filter(r => r.code === 'FIN').length;

    // 计算应该剔除的成绩数量：floor(已完赛轮数 / X) * Y
    const discardCount = Math.floor(completedRaces / discardEveryXRaces) * discardYRaces;

    // 如果没有需要剔除的，返回总分
    if (discardCount <= 0) {
        return {
            totalPoints: races.reduce((sum, r) => sum + (r.points || 0), 0),
            netPoints: races.reduce((sum, r) => sum + (r.points || 0), 0),
            discardedIndices: [],
            discardedRaceIds: []
        };
    }

    // 计算总分
    const totalPoints = races.reduce((sum, r) => sum + (r.points || 0), 0);

    // 找出需要剔除的最差成绩索引
    // 只剔除完赛成绩（FIN），特殊代码的成绩不剔除
    const finishRaceScores = races
        .map((r, index) => ({ ...r, originalIndex: index }))
        .filter(r => r.code === 'FIN')
        .sort((a, b) => (b.points || 0) - (a.points || 0)); // 降序排列，最差的在前面

    const discardedIndices = finishRaceScores
        .slice(0, Math.min(discardCount, finishRaceScores.length))
        .map(r => r.originalIndex);

    // 计算净分数（剔除最差成绩）
    const netPoints = races.reduce((sum, r, index) => {
        if (discardedIndices.includes(index)) {
            return sum; // 剔除这个成绩
        }
        return sum + (r.points || 0);
    }, 0);

    // 返回raceId列表而不是索引，因为后续会转换为对象格式
    const discardedRaceIds = discardedIndices.map(index => races[index].raceId);

    // 调试信息
    console.log('[calculateNetScore] 计分规则:', scoringRules);
    console.log('[calculateNetScore] 完赛轮数:', completedRaces, ', 应去除轮数:', discardCount);
    console.log('[calculateNetScore] 去除的raceId:', discardedRaceIds);
    console.log('[calculateNetScore] 总分:', totalPoints, ', 净分:', netPoints);

    return {
        totalPoints,
        netPoints,
        discardedIndices,
        discardedRaceIds
    };
}

// 初始化测试数据（使用新的数据模型）
function initTestData() {
    const data = readData();

    // 如果已经有新数据结构，跳过初始化
    if (data.teams && data.teamMembers && data.eventRegistrations) {
        return;
    }

    // 初始化新的数据结构
    data.teams = data.teams || [];
    data.teamMembers = data.teamMembers || [];
    data.eventRegistrations = data.eventRegistrations || [];

    // 更新events结构，divisions改为包含类型信息的对象
    if (data.events && data.events.length > 0) {
        data.events.forEach(event => {
            if (event.divisions && Array.isArray(event.divisions)) {
                // 将divisions转换为对象数组
                event.divisions = event.divisions.map(div => {
                    // 如果已经是对象格式，保持不变
                    if (typeof div === 'object' && div.name) {
                        return div;
                    }
                    // 否则转换为新格式，默认为单人船
                    return {
                        name: div,
                        type: 'individual' // 'individual' 或 'team'
                    };
                });
            }
        });
        saveData(data);
    }
}

// 初始化数据
initTestData();

// API路由

// 获取所有赛事
app.get('/api/events', (req, res) => {
    const data = readData();
    res.json({ success: true, data: { events: data.events } });
});

// 获取热门赛事（必须在 /api/events/:id 之前）
app.get('/api/events/featured', (req, res) => {
    const data = readData();
    const featuredEvent = data.events.find(e => e.isFeatured);
    if (featuredEvent) {
        res.json({ success: true, data: { event: featuredEvent } });
    } else {
        // 如果没有设置featured，返回第一个赛事
        const firstEvent = data.events.length > 0 ? data.events[0] : null;
        res.json({ success: true, data: { event: firstEvent } });
    }
});

// 获取赛事详情
app.get('/api/events/:id', (req, res) => {
    const data = readData();
    const event = data.events.find(e => e.id == req.params.id);
    if (event) {
        // 确保divisions是新格式
        if (event.divisions && Array.isArray(event.divisions)) {
            event.divisions = event.divisions.map(div => {
                if (typeof div === 'string') {
                    return { name: div, type: 'individual' };
                }
                return div;
            });
        }
        res.json({ success: true, data: { event } });
    } else {
        res.json({ success: false, message: '赛事不存在' });
    }
});

// 创建赛事
app.post('/api/events', (req, res) => {
    const data = readData();
    if (!data.events) data.events = [];

    const newEvent = {
        id: data.events.length > 0 ? Math.max(...data.events.map(e => e.id)) + 1 : 1,
        name: req.body.name,
        venue: req.body.venue || '',
        startDate: req.body.startDate,
        endDate: req.body.endDate || '',
        status: req.body.status || 'draft',
        divisions: req.body.divisions || [],
        isFeatured: req.body.isFeatured || false,
        heroImage: req.body.heroImage || '',
        eventImage: req.body.eventImage || ''
    };

    data.events.push(newEvent);
    saveData(data);
    res.json({ success: true, data: { event: newEvent } });
});

// 更新赛事
app.put('/api/events/:id', (req, res) => {
    const data = readData();
    const index = data.events.findIndex(e => e.id == req.params.id);
    if (index !== -1) {
        const updates = { ...req.body };

        // 处理divisions更新
        if (updates.divisions) {
            // 确保divisions是新格式
            updates.divisions = updates.divisions.map(div => {
                if (typeof div === 'string') {
                    return { name: div, type: 'individual' };
                }
                return div;
            });
        }

        data.events[index] = { ...data.events[index], ...updates };
        saveData(data);
        res.json({ success: true, data: { event: data.events[index] } });
    } else {
        res.json({ success: false, message: '赛事不存在' });
    }
});

// 删除赛事
app.delete('/api/events/:id', (req, res) => {
    const data = readData();
    const index = data.events.findIndex(e => e.id == req.params.id);
    if (index !== -1) {
        data.events.splice(index, 1);
        saveData(data);
        res.json({ success: true });
    } else {
        res.json({ success: false, message: '赛事不存在' });
    }
});

// 设置热门赛事
app.put('/api/events/:id/featured', (req, res) => {
    const data = readData();
    const eventId = req.params.id;

    // 取消所有赛事的featured状态
    data.events.forEach(e => {
        if (e.isFeatured) e.isFeatured = false;
    });

    // 设置指定赛事为featured
    const event = data.events.find(e => e.id == eventId);
    if (event) {
        event.isFeatured = true;
        saveData(data);
        res.json({ success: true, data: { event } });
    } else {
        res.json({ success: false, message: '赛事不存在' });
    }
});

// 上传Hero背景图片
app.post('/api/hero/upload', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.json({ success: false, message: '请选择要上传的图片' });
    }

    // 返回图片路径
    const imagePath = '/uploads/hero/' + req.file.filename;

    // 更新热门赛事的heroImage字段
    const data = readData();
    const featuredEvent = data.events.find(e => e.isFeatured);
    if (featuredEvent) {
        featuredEvent.heroImage = imagePath;

        // 删除旧的背景图片（如果存在且不是默认的）
        if (featuredEvent.heroImage && featuredEvent.heroImage !== imagePath) {
            const oldImagePath = path.join(__dirname, 'public', featuredEvent.heroImage);
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }
        }

        saveData(data);
        res.json({
            success: true,
            data: {
                imagePath: imagePath,
                event: featuredEvent
            }
        });
    } else {
        // 如果没有热门赛事，仍然保存图片但提示需要先设置热门赛事
        res.json({
            success: true,
            message: '图片已上传，但请先设置热门赛事',
            data: { imagePath: imagePath }
        });
    }
});

// 删除Hero背景图片
app.delete('/api/hero/image', (req, res) => {
    const data = readData();
    const featuredEvent = data.events.find(e => e.isFeatured);

    if (featuredEvent && featuredEvent.heroImage) {
        const imagePath = path.join(__dirname, 'public', featuredEvent.heroImage);

        // 删除文件
        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }

        // 删除数据中的字段
        delete featuredEvent.heroImage;
        saveData(data);

        res.json({ success: true, message: '背景图片已删除' });
    } else {
        res.json({ success: false, message: '没有背景图片' });
    }
});

// 上传排名页面的Hero背景图片
app.post('/api/rankings-hero/upload', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.json({ success: false, message: '请选择要上传的图片' });
    }

    const pageType = req.body.pageType; // individual, team, standings
    if (!pageType || !['individual', 'team', 'standings'].includes(pageType)) {
        return res.json({ success: false, message: '无效的页面类型' });
    }

    // 返回图片路径
    const imagePath = '/uploads/hero/' + req.file.filename;

    // 更新siteSettings中的rankingsHeroImages
    const data = readData();
    if (!data.siteSettings) {
        data.siteSettings = {};
    }
    if (!data.siteSettings.rankingsHeroImages) {
        data.siteSettings.rankingsHeroImages = {
            individual: '',
            team: '',
            standings: ''
        };
    }

    // 删除旧的背景图片（如果存在）
    const oldImagePath = data.siteSettings.rankingsHeroImages[pageType];
    if (oldImagePath) {
        const oldFile = path.join(__dirname, 'public', oldImagePath);
        if (fs.existsSync(oldFile)) {
            fs.unlinkSync(oldFile);
        }
    }

    // 保存新图片路径
    data.siteSettings.rankingsHeroImages[pageType] = imagePath;
    saveData(data);

    res.json({
        success: true,
        data: { imagePath: imagePath }
    });
});

// 删除排名页面的Hero背景图片
app.delete('/api/rankings-hero/image', (req, res) => {
    const pageType = req.query.pageType; // individual, team, standings
    if (!pageType || !['individual', 'team', 'standings'].includes(pageType)) {
        return res.json({ success: false, message: '无效的页面类型' });
    }

    const data = readData();
    if (!data.siteSettings || !data.siteSettings.rankingsHeroImages) {
        return res.json({ success: false, message: '没有背景图片' });
    }

    const imagePath = data.siteSettings.rankingsHeroImages[pageType];
    if (!imagePath) {
        return res.json({ success: false, message: '没有背景图片' });
    }

    // 删除文件
    const file = path.join(__dirname, 'public', imagePath);
    if (fs.existsSync(file)) {
        fs.unlinkSync(file);
    }

    // 删除数据中的字段
    data.siteSettings.rankingsHeroImages[pageType] = '';
    saveData(data);

    res.json({ success: true, message: '背景图片已删除' });
});

// 认证中间件 - 验证管理员身份
function authenticateAdmin(req, res, next) {
    const token = req.headers.authorization;

    if (!token) {
        return res.status(401).json({ success: false, message: '未提供认证令牌' });
    }

    // 简单的 token 验证（实际项目中应使用 JWT）
    if (!token.startsWith('mock-token-')) {
        return res.status(401).json({ success: false, message: '无效的认证令牌' });
    }

    // Token 有效，继续处理请求
    next();
}

// 上传赛事背景图片
app.post('/api/event-hero/upload', authenticateAdmin, uploadEvent.single('image'), (req, res) => {
    if (!req.file) {
        return res.json({ success: false, message: '请选择要上传的图片' });
    }

    const eventId = parseInt(req.body.eventId);
    if (!eventId) {
        return res.json({ success: false, message: '赛事ID无效' });
    }

    // 生成文件路径
    const imagePath = '/uploads/events/' + req.file.filename;

    // 更新赛事的eventImage字段
    const data = readData();
    const event = data.events.find(e => e.id === eventId);
    if (!event) {
        return res.json({ success: false, message: '赛事不存在' });
    }

    // 删除旧的背景图片（如果存在）
    if (event.eventImage && event.eventImage !== imagePath) {
        const oldImagePath = path.join(__dirname, 'public', event.eventImage);
        if (fs.existsSync(oldImagePath)) {
            fs.unlinkSync(oldImagePath);
        }
    }

    event.eventImage = imagePath;
    saveData(data);

    res.json({
        success: true,
        data: {
            imagePath: imagePath,
            event: event
        }
    });
});

// 删除赛事背景图片
app.delete('/api/event-hero/image', authenticateAdmin, (req, res) => {
    const eventId = parseInt(req.query.eventId);
    if (!eventId) {
        return res.json({ success: false, message: '赛事ID无效' });
    }

    const data = readData();
    const event = data.events.find(e => e.id === eventId);

    if (!event) {
        return res.json({ success: false, message: '赛事不存在' });
    }

    if (!event.eventImage) {
        return res.json({ success: false, message: '没有背景图片' });
    }

    // 删除文件
    const imagePath = path.join(__dirname, 'public', event.eventImage);
    if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
    }

    // 删除数据中的字段
    delete event.eventImage;
    saveData(data);

    res.json({ success: true, message: '背景图片已删除' });
});

// 获取所有水手
app.get('/api/sailors', (req, res) => {
    const data = readData();
    res.json({ success: true, data: { sailors: data.sailors } });
});

// 创建水手（只创建个人水手）
app.post('/api/sailors', (req, res) => {
    const data = readData();
    const newSailor = {
        id: data.sailors.length > 0 ? Math.max(...data.sailors.map(s => s.id)) + 1 : 1,
        sailNumber: req.body.sailNumber,
        name: req.body.name,
        englishName: req.body.englishName || '',
        gender: req.body.gender || '',
        club: req.body.club || ''
    };
    data.sailors.push(newSailor);
    saveData(data);
    res.json({ success: true, data: { sailor: newSailor } });
});

// ========== 龙骨船队管理 ==========

// 获取所有船队
app.get('/api/teams', (req, res) => {
    const data = readData();
    const teams = data.teams || [];

    // 为每个船队添加成员信息
    const teamsWithMembers = teams.map(team => {
        const members = (data.teamMembers || [])
            .filter(tm => tm.teamId === team.id)
            .map(tm => {
                const sailor = data.sailors.find(s => s.id === tm.sailorId);
                return sailor ? { ...sailor, role: tm.role } : null;
            })
            .filter(Boolean);

        return {
            ...team,
            members: members
        };
    });

    res.json({ success: true, data: { teams: teamsWithMembers } });
});

// 创建船队
app.post('/api/teams', (req, res) => {
    const data = readData();
    if (!data.teams) data.teams = [];

    const newTeam = {
        id: data.teams.length > 0 ? Math.max(...data.teams.map(t => t.id)) + 1 : 1,
        name: req.body.name,
        club: req.body.club || '',
        sailNumber: req.body.sailNumber || ''
    };

    data.teams.push(newTeam);
    saveData(data);
    res.json({ success: true, data: { team: newTeam } });
});

// 更新船队
app.put('/api/teams/:id', (req, res) => {
    const data = readData();
    if (!data.teams) data.teams = [];

    const index = data.teams.findIndex(t => t.id == req.params.id);
    if (index !== -1) {
        data.teams[index] = {
            ...data.teams[index],
            name: req.body.name || data.teams[index].name,
            club: req.body.club !== undefined ? req.body.club : data.teams[index].club,
            sailNumber: req.body.sailNumber !== undefined ? req.body.sailNumber : data.teams[index].sailNumber
        };
        saveData(data);
        res.json({ success: true, data: { team: data.teams[index] } });
    } else {
        res.json({ success: false, message: '船队不存在' });
    }
});

// 删除船队
app.delete('/api/teams/:id', (req, res) => {
    const data = readData();
    if (!data.teams) data.teams = [];

    const index = data.teams.findIndex(t => t.id == req.params.id);
    if (index !== -1) {
        const teamId = parseInt(req.params.id);

        // 删除船队的所有成员关联
        if (data.teamMembers) {
            data.teamMembers = data.teamMembers.filter(tm => tm.teamId !== teamId);
        }

        // 删除船队
        data.teams.splice(index, 1);
        saveData(data);
        res.json({ success: true });
    } else {
        res.json({ success: false, message: '船队不存在' });
    }
});

// 添加成员到船队
app.post('/api/teams/:teamId/members', (req, res) => {
    const data = readData();
    if (!data.teamMembers) data.teamMembers = [];

    const teamId = parseInt(req.params.teamId);
    const sailorId = parseInt(req.body.sailorId);
    const role = req.body.role || 'member'; // 'skipper' (舵手) 或 'member' (队员)

    // 验证船队存在
    const team = data.teams.find(t => t.id === teamId);
    if (!team) {
        return res.json({ success: false, message: '船队不存在' });
    }

    // 验证水手存在
    const sailor = data.sailors.find(s => s.id === sailorId);
    if (!sailor) {
        return res.json({ success: false, message: '水手不存在' });
    }

    // 检查是否已经是该船队成员
    const existing = data.teamMembers.find(tm => tm.teamId === teamId && tm.sailorId === sailorId);
    if (existing) {
        return res.json({ success: false, message: '该水手已在此船队中' });
    }

    // 添加成员
    data.teamMembers.push({
        id: Date.now() + Math.random(),
        teamId,
        sailorId,
        role,
        joinDate: new Date().toISOString().split('T')[0]
    });

    saveData(data);
    res.json({ success: true });
});

// 移除船队成员
app.delete('/api/teams/:teamId/members/:sailorId', (req, res) => {
    const data = readData();
    if (!data.teamMembers) data.teamMembers = [];

    const teamId = parseInt(req.params.teamId);
    const sailorId = parseInt(req.params.sailorId);

    const index = data.teamMembers.findIndex(tm => tm.teamId === teamId && tm.sailorId === sailorId);
    if (index !== -1) {
        data.teamMembers.splice(index, 1);
        saveData(data);
        res.json({ success: true });
    } else {
        res.json({ success: false, message: '成员关联不存在' });
    }
});

// 更新成员角色
app.put('/api/teams/:teamId/members/:sailorId', (req, res) => {
    const data = readData();
    if (!data.teamMembers) data.teamMembers = [];

    const teamId = parseInt(req.params.teamId);
    const sailorId = parseInt(req.params.sailorId);
    const role = req.body.role;

    const tm = data.teamMembers.find(tm => tm.teamId === teamId && tm.sailorId === sailorId);
    if (tm) {
        tm.role = role;
        saveData(data);
        res.json({ success: true });
    } else {
        res.json({ success: false, message: '成员关联不存在' });
    }
});

// 更新水手
app.put('/api/sailors/:id', (req, res) => {
    const data = readData();
    const index = data.sailors.findIndex(s => s.id == req.params.id);
    if (index !== -1) {
        const sailor = data.sailors[index];
        data.sailors[index] = {
            ...sailor,
            sailNumber: req.body.sailNumber || sailor.sailNumber,
            name: req.body.name || sailor.name,
            englishName: req.body.englishName || sailor.englishName,
            gender: req.body.gender !== undefined ? req.body.gender : sailor.gender,
            club: req.body.club !== undefined ? req.body.club : sailor.club,
            sailorType: req.body.sailorType || sailor.sailorType
        };
        saveData(data);
        res.json({ success: true, data: { sailor: data.sailors[index] } });
    } else {
        res.json({ success: false, message: '水手不存在' });
    }
});

// 删除水手
app.delete('/api/sailors/:id', (req, res) => {
    const data = readData();
    const index = data.sailors.findIndex(s => s.id == req.params.id);
    if (index !== -1) {
        data.sailors.splice(index, 1);
        saveData(data);
        res.json({ success: true });
    } else {
        res.json({ success: false, message: '水手不存在' });
    }
});

// 获取比赛轮次
app.get('/api/races', (req, res) => {
    const data = readData();
    const eventId = req.query.eventId;
    const division = req.query.division;
    let races = data.races;

    // 按赛事过滤
    if (eventId) {
        races = races.filter(r => r.eventId == eventId);
    }

    // 按级别过滤
    if (division) {
        races = races.filter(r => r.division === division);
    }

    res.json({ success: true, data: { races } });
});

// 获取下一个轮次编号
app.get('/api/races/next-number', (req, res) => {
    const data = readData();
    const eventId = parseInt(req.query.eventId);
    const division = req.query.division;

    if (!eventId || !division) {
        return res.json({ success: false, message: '缺少必要参数' });
    }

    // 获取该赛事该级别的所有轮次，按轮次编号排序
    const eventRaces = data.races.filter(r => r.eventId == eventId && r.division === division);
    const maxNumber = eventRaces.length > 0 ? Math.max(...eventRaces.map(r => r.raceNumber)) : 0;

    res.json({
        success: true,
        data: { nextNumber: maxNumber + 1 }
    });
});

// 创建比赛轮次
app.post('/api/races', (req, res) => {
    const data = readData();
    const eventId = parseInt(req.body.eventId);
    const division = req.body.division;

    // 自动生成轮次编号
    const eventRaces = data.races.filter(r => r.eventId == eventId && r.division === division);
    const maxNumber = eventRaces.length > 0 ? Math.max(...eventRaces.map(r => r.raceNumber)) : 0;

    // 获取当前最大的ID并+1，避免ID重复
    const maxId = data.races.length > 0 ? Math.max(...data.races.map(r => r.id)) : 0;
    const newRace = {
        id: maxId + 1,
        eventId: eventId,
        division: division,
        raceNumber: maxNumber + 1,
        date: req.body.date,
        status: req.body.status || 'scheduled',
        scoringRules: req.body.scoringRules || { enabled: false, discardEveryXRaces: 5, discardYRaces: 1 }
    };
    data.races.push(newRace);
    saveData(data);
    res.json({ success: true, data: { race: newRace } });
});

// 更新比赛轮次
app.put('/api/races/:id', (req, res) => {
    const data = readData();
    const index = data.races.findIndex(r => r.id == req.params.id);
    if (index !== -1) {
        data.races[index] = { ...data.races[index], ...req.body };
        saveData(data);
        res.json({ success: true, data: { race: data.races[index] } });
    } else {
        res.json({ success: false, message: '比赛不存在' });
    }
});

// 删除比赛轮次
app.delete('/api/races/:id', (req, res) => {
    const data = readData();
    const index = data.races.findIndex(r => r.id == req.params.id);
    if (index !== -1) {
        const deletedRace = data.races[index];
        const raceId = parseInt(req.params.id);

        // 删除相关的成绩记录
        data.results = data.results.filter(r => r.raceId !== raceId);

        // 删除比赛
        data.races.splice(index, 1);

        // 自动调整同一赛事同一级别的后续轮次编号
        const eventRaces = data.races.filter(
            r => r.eventId == deletedRace.eventId && r.division === deletedRace.division
        );

        // 重新编号：按原始ID排序后重新分配轮次编号
        eventRaces.sort((a, b) => a.id - b.id).forEach((race, idx) => {
            race.raceNumber = idx + 1;
        });

        saveData(data);
        res.json({ success: true });
    } else {
        res.json({ success: false, message: '比赛不存在' });
    }
});

// 获取赛事的参赛登记（支持个人和船队）
app.get('/api/events/:eventId/registrations', (req, res) => {
    const data = readData();
    const eventId = parseInt(req.params.eventId);
    const division = req.query.division; // 可选，按级别筛选

    const event = data.events.find(e => e.id === eventId);
    if (!event) {
        return res.json({ success: false, message: '赛事不存在' });
    }

    if (!data.eventRegistrations) data.eventRegistrations = [];

    // 获取该赛事的登记记录
    let registrations = data.eventRegistrations.filter(er => er.eventId === eventId);

    // 如果指定了级别，进行筛选
    if (division) {
        registrations = registrations.filter(er => er.division === division);
    }

    // 为每个登记获取详细信息
    const registrationDetails = registrations.map(reg => {
        if (reg.type === 'individual') {
            // 个人水手
            const sailor = data.sailors.find(s => s.id === reg.sailorId);
            return {
                ...reg,
                sailor: sailor || null
            };
        } else {
            // 船队
            const team = data.teams ? data.teams.find(t => t.id === reg.teamId) : null;
            const members = [];

            // 获取船队成员
            if (team && data.teamMembers) {
                data.teamMembers
                    .filter(tm => tm.teamId === team.id)
                    .forEach(tm => {
                        const sailor = data.sailors.find(s => s.id === tm.sailorId);
                        if (sailor) {
                            members.push({ ...sailor, role: tm.role });
                        }
                    });
            }

            return {
                ...reg,
                team: team ? { ...team, members } : null
            };
        }
    }).filter(r => r.type === 'individual' ? r.sailor : r.team);

    res.json({
        success: true,
        data: {
            registrations: registrationDetails,
            divisions: event.divisions || []
        }
    });
});

// 添加登记到赛事（支持个人和船队）
app.post('/api/events/:eventId/registrations', (req, res) => {
    const data = readData();
    const eventId = parseInt(req.params.eventId);
    const { type, division, sailorId, teamId } = req.body; // type: 'individual' 或 'team'

    const event = data.events.find(e => e.id === eventId);
    if (!event) {
        return res.json({ success: false, message: '赛事不存在' });
    }

    // 验证级别存在
    const divisionObj = event.divisions.find(d => d.name === division);
    if (!divisionObj) {
        return res.json({ success: false, message: '级别不存在' });
    }

    // 验证级别类型匹配
    if (type !== divisionObj.type) {
        return res.json({
            success: false,
            message: `级别"${division}"是${divisionObj.type === 'individual' ? '单人船' : '龙骨船'}级别，不能登记${type === 'individual' ? '个人水手' : '船队'}`
        });
    }

    if (!data.eventRegistrations) data.eventRegistrations = [];

    // 检查是否已经登记
    let existing;
    if (type === 'individual') {
        existing = data.eventRegistrations.find(er =>
            er.eventId === eventId && er.division === division && er.sailorId === sailorId
        );
    } else {
        existing = data.eventRegistrations.find(er =>
            er.eventId === eventId && er.division === division && er.teamId === teamId
        );
    }

    if (existing) {
        return res.json({ success: false, message: '该对象已在此级别中登记' });
    }

    // 添加登记记录
    const registration = {
        id: Date.now() + Math.random(),
        eventId,
        division,
        type
    };

    if (type === 'individual') {
        // 验证水手存在
        const sailor = data.sailors.find(s => s.id === sailorId);
        if (!sailor) {
            return res.json({ success: false, message: '水手不存在' });
        }
        registration.sailorId = sailorId;
    } else {
        // 验证船队存在
        const team = data.teams ? data.teams.find(t => t.id === teamId) : null;
        if (!team) {
            return res.json({ success: false, message: '船队不存在' });
        }
        registration.teamId = teamId;
    }

    data.eventRegistrations.push(registration);
    saveData(data);
    res.json({ success: true });
});

// 从赛事移除登记
app.delete('/api/events/:eventId/registrations/:registrationId', (req, res) => {
    const data = readData();
    const eventId = parseInt(req.params.eventId);
    const registrationId = parseFloat(req.params.registrationId);

    if (!data.eventRegistrations) {
        return res.json({ success: false, message: '记录不存在' });
    }

    const index = data.eventRegistrations.findIndex(er =>
        er.eventId === eventId && er.id === registrationId
    );

    if (index !== -1) {
        data.eventRegistrations.splice(index, 1);
        saveData(data);
        res.json({ success: true });
    } else {
        res.json({ success: false, message: '记录不存在' });
    }
});

// 获取赛事的参赛水手列表（用于成绩录入，支持个人水手和船队）
app.get('/api/events/:eventId/sailors', (req, res) => {
    const data = readData();
    const eventId = parseInt(req.params.eventId);

    const event = data.events.find(e => e.id === eventId);
    if (!event) {
        return res.json({ success: false, message: '赛事不存在' });
    }

    if (!data.eventRegistrations) data.eventRegistrations = [];

    const sailors = [];

    // 1. 获取该赛事的所有个人水手登记
    const individualRegistrations = data.eventRegistrations.filter(
        er => er.eventId === eventId && er.type === 'individual'
    );

    individualRegistrations.forEach(reg => {
        const sailor = data.sailors.find(s => s.id === reg.sailorId);
        if (sailor) {
            sailors.push({
                ...sailor,
                division: reg.division
            });
        }
    });

    // 2. 获取该赛事的所有船队登记，并转换为类似水手的格式
    const teamRegistrations = data.eventRegistrations.filter(
        er => er.eventId === eventId && er.type === 'team'
    );

    if (data.teams) {
        teamRegistrations.forEach(reg => {
            const team = data.teams.find(t => t.id === reg.teamId);
            if (team) {
                // 将船队格式化为类似水手的结构，以便前端能够统一处理
                sailors.push({
                    id: team.id,
                    sailNumber: team.name, // 使用船队名称作为帆号
                    name: team.name,       // 船队名称
                    englishName: '',
                    gender: '',
                    club: team.club || '',
                    division: reg.division,
                    isTeam: true            // 标记这是一个船队
                });
            }
        });
    }

    res.json({ success: true, data: { sailors } });
});

// 获取排行榜（支持个人和船队）
app.get('/api/standings', (req, res) => {
    const data = readData();
    const eventId = req.query.eventId;
    const division = req.query.division;

    if (!eventId || !division) {
        return res.json({ success: false, message: '缺少必要参数' });
    }

    // 获取赛事信息
    const event = data.events.find(e => e.id == eventId);
    if (!event) {
        return res.json({ success: false, message: '赛事不存在' });
    }

    // 获取级别信息
    const divisionObj = event.divisions.find(d => d.name === division);
    if (!divisionObj) {
        return res.json({ success: false, message: '级别不存在' });
    }

    // 获取相关比赛
    let races = data.races.filter(r => r.eventId == eventId && r.division === division);

    // 获取计分规则（从第一个启用了计分规则的轮次获取，如果没有则使用默认值）
    let scoringRules = {
        enabled: false,
        discardEveryXRaces: 5,
        discardYRaces: 1
    };

    const raceWithScoring = races.find(r => r.scoringRules && r.scoringRules.enabled);
    if (raceWithScoring && raceWithScoring.scoringRules) {
        scoringRules = raceWithScoring.scoringRules;
    }

    console.log('[API /standings] eventId:', eventId, 'division:', division);
    console.log('[API /standings] 轮次数:', races.length, '计分规则:', scoringRules);

    const raceIds = races.map(r => r.id);

    if (divisionObj.type === 'individual') {
        // 个人水手排名
        const standings = {};

        data.results.forEach(result => {
            if (raceIds.includes(result.raceId)) {
                if (!standings[result.sailorId]) {
                    const sailor = data.sailors.find(s => s.id === result.sailorId);
                    standings[result.sailorId] = {
                        sailorId: result.sailorId,
                        sailorName: sailor ? sailor.name : '未知',
                        sailNumber: sailor ? sailor.sailNumber : '',
                        club: sailor ? sailor.club : '',
                        totalPoints: 0,
                        netPoints: 0,
                        races: []
                    };
                }
                standings[result.sailorId].races.push({
                    raceId: result.raceId,
                    points: result.points,
                    code: result.code,
                    position: result.position
                });
            }
        });

        // 计算净成绩
        Object.keys(standings).forEach(sailorId => {
            const sailor = standings[sailorId];
            const scoreResult = calculateNetScore(sailor.races, scoringRules);
            sailor.totalPoints = scoreResult.totalPoints;
            sailor.netPoints = scoreResult.netPoints;

            // 转换 races 数组为对象格式（保持向后兼容）
            const racesObj = {};
            sailor.races.forEach((r) => {
                racesObj[r.raceId] = {
                    ...r,
                    discarded: scoreResult.discardedRaceIds.includes(r.raceId)
                };
            });
            sailor.races = racesObj;
        });

        const sortedStandings = Object.values(standings).sort((a, b) => a.netPoints - b.netPoints);

        // 调试：输出第一个船队的详细信息
        if (sortedStandings.length > 0) {
            console.log('[DEBUG] 第一个船队:', JSON.stringify(sortedStandings[0], null, 2));
        }

        res.json({
            success: true,
            data: {
                standings: sortedStandings,
                type: 'individual',
                scoringRules
            }
        });

    } else {
        // 船队排名
        const standings = {};

        // 获取该级别的所有船队登记
        const teamRegistrations = (data.eventRegistrations || [])
            .filter(er => er.eventId == eventId && er.division === division && er.type === 'team');

        data.results.forEach(result => {
            if (raceIds.includes(result.raceId)) {
                // 在新系统中，船队的成绩也应该通过sailorId记录
                // 但这里我们需要区分是船队的成绩还是个人的
                // 为了兼容性，我们假设sailorId实际上存储的是teamId
                if (!standings[result.sailorId]) {
                    const team = data.teams ? data.teams.find(t => t.id === result.sailorId) : null;
                    standings[result.sailorId] = {
                        sailorId: result.sailorId,
                        sailorName: team ? team.name : '未知',
                        sailNumber: team ? (team.sailNumber || team.name) : '',
                        club: team ? team.club : '',
                        totalPoints: 0,
                        netPoints: 0,
                        races: []
                    };
                }
                standings[result.sailorId].races.push({
                    raceId: result.raceId,
                    points: result.points,
                    code: result.code,
                    position: result.position
                });
            }
        });

        // 计算净成绩
        Object.keys(standings).forEach(teamId => {
            const team = standings[teamId];
            const scoreResult = calculateNetScore(team.races, scoringRules);
            team.totalPoints = scoreResult.totalPoints;
            team.netPoints = scoreResult.netPoints;

            // 转换 races 数组为对象格式（保持向后兼容）
            const racesObj = {};
            team.races.forEach((r) => {
                racesObj[r.raceId] = {
                    ...r,
                    discarded: scoreResult.discardedRaceIds.includes(r.raceId)
                };
            });
            team.races = racesObj;
        });

        const sortedStandings = Object.values(standings).sort((a, b) => a.netPoints - b.netPoints);
        res.json({
            success: true,
            data: {
                standings: sortedStandings,
                type: 'team',
                scoringRules
            }
        });
    }
});

// 获取水手综合排名（跨所有赛事，基于低分计分法）
app.get('/api/sailor-rankings', (req, res) => {
    const data = readData();

    // 计算每个水手的统计数据
    const sailorStats = {};

    // 只初始化个人水手（所有水手现在都是个人）
    data.sailors.forEach(sailor => {
        sailorStats[sailor.id] = {
            sailorId: sailor.id,
            sailNumber: sailor.sailNumber,
            name: sailor.name,
            club: sailor.club || '-',
            totalPoints: 0,
            raceCount: 0,
            firstPlaceCount: 0,
            top3Count: 0,
            results: []
        };
    });

    // 遍历所有比赛结果
    data.results.forEach(result => {
        if (sailorStats[result.sailorId]) {
            const stats = sailorStats[result.sailorId];
            stats.totalPoints += result.points;
            stats.raceCount++;
            stats.results.push({
                raceId: result.raceId,
                position: result.position,
                code: result.code,
                points: result.points
            });

            // 统计第1名和前3名
            if (result.code === 'FIN') {
                if (result.position === 1) {
                    stats.firstPlaceCount++;
                }
                if (result.position <= 3) {
                    stats.top3Count++;
                }
            }
        }
    });

    // 过滤出至少参加1轮比赛的水手，并计算平均积分
    const qualifiedSailors = Object.values(sailorStats)
        .filter(stats => stats.raceCount > 0)
        .map(stats => ({
            ...stats,
            averagePoints: stats.raceCount > 0 ? (stats.totalPoints / stats.raceCount).toFixed(2) : '0.00'
        }));

    // 排序规则：
    // 1. 总积分越低越好
    // 2. 总积分相同时，参赛次数越多越好
    // 3. 前两项都相同时，第1名数量越多越好
    qualifiedSailors.sort((a, b) => {
        if (a.totalPoints !== b.totalPoints) {
            return a.totalPoints - b.totalPoints;
        }
        if (a.raceCount !== b.raceCount) {
            return b.raceCount - a.raceCount;
        }
        return b.firstPlaceCount - a.firstPlaceCount;
    });

    // 添加排名
    qualifiedSailors.forEach((sailor, index) => {
        sailor.rank = index + 1;
    });

    res.json({ success: true, data: { sailors: qualifiedSailors } });
});

// 获取个人水手排名（中帆协公式）
app.get('/api/individual-rankings', (req, res) => {
    const data = readData();

    // 计算每个水手的单场比赛积分
    const sailorRacePoints = {};

    // 所有水手都是个人水手
    data.sailors.forEach(sailor => {
        sailorRacePoints[sailor.id] = {
            sailorId: sailor.id,
            sailNumber: sailor.sailNumber,
            name: sailor.name,
            club: sailor.club || '-',
            racePoints: [], // 每场比赛的积分
            firstPlaceCount: 0,
            top3Count: 0,
            totalRaces: 0
        };
    });

    // 遍历所有比赛，计算每场比赛的积分
    data.races.forEach(race => {
        // 获取该比赛所属赛事和级别
        const event = data.events.find(e => e.id === race.eventId);
        if (!event) return;

        const divisionObj = event.divisions.find(d => d.name === race.division);
        if (!divisionObj || divisionObj.type !== 'individual') return; // 只处理个人级别的比赛

        // 获取该比赛的所有成绩
        const raceResults = data.results.filter(r => r.raceId === race.id);

        // 计算该比赛的参赛人数（有成绩记录的）
        const N = raceResults.length;

        if (N === 0) return;

        // 为每个参赛水手计算积分
        raceResults.forEach(result => {
            if (sailorRacePoints[result.sailorId]) {
                const stats = sailorRacePoints[result.sailorId];

                // 使用中帆协公式：C = 100 × (N-P+1)/N
                let points = 0;
                if (result.code === 'FIN' && result.position > 0) {
                    points = 100 * (N - result.position + 1) / N;
                    // 统计第1名和前3名
                    if (result.position === 1) {
                        stats.firstPlaceCount++;
                    }
                    if (result.position <= 3) {
                        stats.top3Count++;
                    }
                } else {
                    // DNS, DNC, DNF, DSQ等：积分为0
                    points = 0;
                }

                stats.racePoints.push(points);
                stats.totalRaces++;
            }
        });
    });

    // 计算每个水手的总积分：取最好的5场比赛
    const qualifiedSailors = Object.values(sailorRacePoints)
        .filter(stats => stats.totalRaces > 0)
        .map(stats => {
            // 按积分从高到低排序，取前5场
            const sortedPoints = [...stats.racePoints].sort((a, b) => b - a);
            const top5Points = sortedPoints.slice(0, 5);
            const totalPoints = top5Points.reduce((sum, p) => sum + p, 0);

            return {
                ...stats,
                totalPoints: parseFloat(totalPoints.toFixed(2)),
                averagePoints: stats.totalRaces > 0 ? (top5Points.reduce((sum, p) => sum + p, 0) / Math.min(5, stats.totalRaces)).toFixed(2) : '0.00',
                countedRaces: Math.min(5, stats.totalRaces)
            };
        });

    // 排序规则：按总积分从高到低排序
    qualifiedSailors.sort((a, b) => b.totalPoints - a.totalPoints);

    // 添加排名
    qualifiedSailors.forEach((sailor, index) => {
        sailor.rank = index + 1;
    });

    res.json({ success: true, data: { sailors: qualifiedSailors } });
});

// 获取龙骨船队排名（中帆协公式）
app.get('/api/team-rankings', (req, res) => {
    const data = readData();

    // 计算每个船队的单场比赛积分
    const teamRacePoints = {};

    // 初始化所有船队
    if (data.teams) {
        data.teams.forEach(team => {
            teamRacePoints[team.id] = {
                teamId: team.id,
                sailNumber: team.name, // 使用船队名称作为帆号显示
                name: team.name,
                club: team.club || '-',
                racePoints: [], // 每场比赛的积分
                firstPlaceCount: 0,
                top3Count: 0,
                totalRaces: 0
            };
        });
    }

    // 遍历所有比赛，只处理船队级别的比赛
    data.races.forEach(race => {
        // 获取该比赛所属赛事和级别
        const event = data.events.find(e => e.id === race.eventId);
        if (!event) return;

        const divisionObj = event.divisions.find(d => d.name === race.division);
        if (!divisionObj || divisionObj.type !== 'team') return; // 只处理船队级别的比赛

        // 获取该比赛的所有成绩
        const raceResults = data.results.filter(r => r.raceId === race.id);

        // 计算该比赛的参赛船队数（有成绩记录的）
        const N = raceResults.length;

        if (N === 0) return;

        // 为每个参赛船队计算积分
        raceResults.forEach(result => {
            if (teamRacePoints[result.sailorId]) { // sailorId实际存储的是teamId
                const stats = teamRacePoints[result.sailorId];

                // 使用中帆协公式：C = 100 × (N-P+1)/N
                let points = 0;
                if (result.code === 'FIN' && result.position > 0) {
                    points = 100 * (N - result.position + 1) / N;
                    // 统计第1名和前3名
                    if (result.position === 1) {
                        stats.firstPlaceCount++;
                    }
                    if (result.position <= 3) {
                        stats.top3Count++;
                    }
                } else {
                    // DNS, CNC, DNF, DSQ等：积分为0
                    points = 0;
                }

                stats.racePoints.push(points);
                stats.totalRaces++;
            }
        });
    });

    // 计算每个船队的总积分：取最好的5场比赛
    const qualifiedTeams = Object.values(teamRacePoints)
        .filter(stats => stats.totalRaces > 0)
        .map(stats => {
            // 按积分从高到低排序，取前5场
            const sortedPoints = [...stats.racePoints].sort((a, b) => b - a);
            const top5Points = sortedPoints.slice(0, 5);
            const totalPoints = top5Points.reduce((sum, p) => sum + p, 0);

            return {
                ...stats,
                totalPoints: parseFloat(totalPoints.toFixed(2)),
                averagePoints: stats.totalRaces > 0 ? (top5Points.reduce((sum, p) => sum + p, 0) / Math.min(5, stats.totalRaces)).toFixed(2) : '0.00',
                countedRaces: Math.min(5, stats.totalRaces)
            };
        });

    // 排序规则：按总积分从高到低排序
    qualifiedTeams.sort((a, b) => b.totalPoints - a.totalPoints);

    // 添加排名
    qualifiedTeams.forEach((team, index) => {
        team.rank = index + 1;
    });

    res.json({ success: true, data: { sailors: qualifiedTeams } });
});

// 录入成绩（支持更新已有成绩）
app.post('/api/results', (req, res) => {
    const data = readData();
    const { raceId, sailorId, position, code, points } = req.body;

    // 检查是否已存在该水手在该轮次的成绩
    const existingIndex = data.results.findIndex(
        r => r.raceId === raceId && r.sailorId === sailorId
    );

    if (existingIndex !== -1) {
        // 更新已有成绩
        data.results[existingIndex] = {
            ...data.results[existingIndex],
            position,
            code,
            points
        };
        saveData(data);
        res.json({ success: true, data: { result: data.results[existingIndex] } });
    } else {
        // 添加新成绩
        const newResult = {
            id: data.results.length + 1,
            raceId,
            sailorId,
            position,
            code,
            points
        };
        data.results.push(newResult);
        saveData(data);
        res.json({ success: true, data: { result: newResult } });
    }
});

// 获取所有成绩
app.get('/api/results', (req, res) => {
    const data = readData();
    const raceId = req.query.raceId;
    let results = data.results;
    if (raceId) {
        results = results.filter(r => r.raceId == raceId);
    }
    res.json({ success: true, data: { results } });
});

// 获取统计
app.get('/api/stats', (req, res) => {
    const data = readData();
    res.json({
        success: true,
        data: {
            stats: {
                totalSailors: data.sailors.length,
                totalEvents: data.events.length,
                totalRaces: data.races.filter(r => r.status === 'completed').length
            }
        }
    });
});

// 获取站点设置
app.get('/api/site-settings', (req, res) => {
    const data = readData();
    res.json({
        success: true,
        data: {
            siteSettings: data.siteSettings || { rankingsHeroImages: { individual: '', team: '', standings: '' } }
        }
    });
});

// ========== 推文管理 ==========

// 获取所有推文（支持分页、筛选）
app.get('/api/posts', (req, res) => {
    const data = readData();
    let posts = data.posts || [];

    // 筛选参数
    const status = req.query.status; // published, draft
    const category = req.query.category;
    const featured = req.query.featured; // true, false
    const search = req.query.search;

    // 状态筛选
    if (status) {
        posts = posts.filter(p => p.status === status);
    }

    // 分类筛选
    if (category) {
        posts = posts.filter(p => p.category === category);
    }

    // 推荐筛选
    if (featured === 'true') {
        posts = posts.filter(p => p.featured === true);
    }

    // 搜索
    if (search) {
        const searchLower = search.toLowerCase();
        posts = posts.filter(p =>
            p.title.toLowerCase().includes(searchLower) ||
            p.excerpt.toLowerCase().includes(searchLower) ||
            (p.content && p.content.toLowerCase().includes(searchLower))
        );
    }

    // 排序：先按order字段排序（如果有），然后按发布时间排序
    posts.sort((a, b) => {
        // 如果两个推文都有order字段，按order升序排序（order值越小越靠前）
        const aOrder = a.order !== undefined ? a.order : 999999;
        const bOrder = b.order !== undefined ? b.order : 999999;

        if (aOrder !== bOrder) {
            return aOrder - bOrder;
        }

        // order相同，按发布时间倒序
        return new Date(b.publishedAt) - new Date(a.publishedAt);
    });

    // 分页
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const paginatedPosts = posts.slice(startIndex, endIndex);

    res.json({
        success: true,
        data: {
            posts: paginatedPosts,
            pagination: {
                total: posts.length,
                page: page,
                limit: limit,
                totalPages: Math.ceil(posts.length / limit)
            }
        }
    });
});

// 获取推荐推文（首页展示用）
app.get('/api/posts/featured', (req, res) => {
    const data = readData();
    const limit = parseInt(req.query.limit) || 4;

    let featuredPosts = (data.posts || [])
        .filter(p => p.status === 'published' && p.featured === true)
        .sort((a, b) => {
            // 按order字段排序，order值越小越靠前
            const aOrder = a.order !== undefined ? a.order : 999999;
            const bOrder = b.order !== undefined ? b.order : 999999;

            if (aOrder !== bOrder) {
                return aOrder - bOrder;
            }

            // order相同，按发布时间倒序
            return new Date(b.publishedAt) - new Date(a.publishedAt);
        })
        .slice(0, limit);

    // 如果没有足够的推荐推文，补充最新的已发布推文
    if (featuredPosts.length < limit) {
        const otherPosts = (data.posts || [])
            .filter(p => p.status === 'published' && !p.featured)
            .sort((a, b) => {
                const aOrder = a.order !== undefined ? a.order : 999999;
                const bOrder = b.order !== undefined ? b.order : 999999;

                if (aOrder !== bOrder) {
                    return aOrder - bOrder;
                }

                return new Date(b.publishedAt) - new Date(a.publishedAt);
            });

        featuredPosts = [...featuredPosts, ...otherPosts.slice(0, limit - featuredPosts.length)];
    }

    res.json({ success: true, data: { posts: featuredPosts } });
});

// 根据slug获取推文详情（增加浏览计数）
app.get('/api/posts/:slug', (req, res) => {
    const data = readData();
    const post = (data.posts || []).find(p => p.slug === req.params.slug);

    if (post) {
        // 增加浏览计数
        post.viewCount = (post.viewCount || 0) + 1;
        saveData(data);

        res.json({ success: true, data: { post } });
    } else {
        res.json({ success: false, message: '推文不存在' });
    }
});

// 根据ID获取推文（管理后台用）
app.get('/api/posts/by-id/:id', (req, res) => {
    const data = readData();
    const post = (data.posts || []).find(p => p.id == req.params.id);

    if (post) {
        res.json({ success: true, data: { post } });
    } else {
        res.json({ success: false, message: '推文不存在' });
    }
});

// 创建推文（需认证）
app.post('/api/posts', authenticateAdmin, (req, res) => {
    const data = readData();
    if (!data.posts) data.posts = [];

    // 生成唯一的slug
    let baseSlug = req.body.title
        .toLowerCase()
        .trim()
        .replace(/[\s\W-]+/g, '-')
        .replace(/^-+|-+$/g, '');

    // 如果slug为空（比如中文标题），使用默认格式
    if (!baseSlug) {
        baseSlug = 'post';
    }

    let slug = baseSlug;
    let counter = 1;
    while (data.posts.find(p => p.slug === slug)) {
        slug = baseSlug + '-' + counter;
        counter++;
    }

    const newPost = {
        id: data.posts.length > 0 ? Math.max(...data.posts.map(p => p.id)) + 1 : 1,
        title: req.body.title,
        slug: slug,
        excerpt: req.body.excerpt || '',
        content: req.body.content || '',
        coverImage: req.body.coverImage || '',
        heroImage: req.body.heroImage || '',
        author: req.body.author || '管理员',
        category: req.body.category || '新闻',
        tags: req.body.tags || [],
        status: req.body.status || 'draft',
        featured: req.body.featured || false,
        publishedAt: req.body.status === 'published' ? new Date().toISOString() : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        viewCount: 0,
        order: req.body.order !== undefined ? req.body.order : 0
    };

    data.posts.push(newPost);
    saveData(data);
    res.json({ success: true, data: { post: newPost } });
});

// 批量更新推文排序（需认证）- 必须放在 /api/posts/:id 之前
app.put('/api/posts/reorder', authenticateAdmin, (req, res) => {
    console.log('=== /api/posts/reorder called ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));

    const data = readData();
    const { orders } = req.body; // 格式: [{id: 1, order: 0}, {id: 2, order: 1}, ...]

    if (!orders || !Array.isArray(orders)) {
        console.log('Invalid orders parameter');
        return res.json({ success: false, message: '无效的orders参数' });
    }

    console.log('Total posts in data:', data.posts ? data.posts.length : 0);
    console.log('Orders to update:', orders);

    let updatedCount = 0;
    orders.forEach(item => {
        const post = (data.posts || []).find(p => p.id == item.id);
        console.log(`Looking for post with id ${item.id} (type: ${typeof item.id}):`, post ? 'Found' : 'Not found');
        if (post) {
            post.order = item.order;
            post.updatedAt = new Date().toISOString();
            updatedCount++;
        }
    });

    saveData(data);
    console.log('Updated count:', updatedCount);
    res.json({ success: true, message: `已更新${updatedCount}个推文的排序` });
});

// 更新推文（需认证）
app.put('/api/posts/:id', authenticateAdmin, (req, res) => {
    const data = readData();
    const index = (data.posts || []).findIndex(p => p.id == req.params.id);

    if (index !== -1) {
        const post = data.posts[index];
        const updates = { ...req.body };

        // 如果状态从draft变为published，设置发布时间
        if (post.status !== 'published' && updates.status === 'published') {
            updates.publishedAt = new Date().toISOString();
        }

        // 如果标题改变，重新生成slug
        if (updates.title && updates.title !== post.title) {
            let baseSlug = updates.title
                .toLowerCase()
                .trim()
                .replace(/[\s\W-]+/g, '-')
                .replace(/^-+|-+$/g, '');

            let slug = baseSlug;
            let counter = 1;
            while (data.posts.find(p => p.slug === slug && p.id !== post.id)) {
                slug = baseSlug + '-' + counter;
                counter++;
            }
            updates.slug = slug;
        }

        data.posts[index] = {
            ...post,
            ...updates,
            updatedAt: new Date().toISOString()
        };

        saveData(data);
        res.json({ success: true, data: { post: data.posts[index] } });
    } else {
        res.json({ success: false, message: '推文不存在' });
    }
});

// 删除推文（需认证）
app.delete('/api/posts/:id', authenticateAdmin, (req, res) => {
    const data = readData();
    const index = (data.posts || []).findIndex(p => p.id == req.params.id);

    if (index !== -1) {
        const post = data.posts[index];

        // 删除封面图片（如果存在）
        if (post.coverImage) {
            const imagePath = path.join(__dirname, 'public', post.coverImage);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        data.posts.splice(index, 1);
        saveData(data);
        res.json({ success: true });
    } else {
        res.json({ success: false, message: '推文不存在' });
    }
});

// 设置推荐状态（需认证）
app.put('/api/posts/:id/featured', authenticateAdmin, (req, res) => {
    const data = readData();
    const post = (data.posts || []).find(p => p.id == req.params.id);

    if (post) {
        post.featured = req.body.featured !== undefined ? req.body.featured : true;
        post.updatedAt = new Date().toISOString();
        saveData(data);
        res.json({ success: true, data: { post } });
    } else {
        res.json({ success: false, message: '推文不存在' });
    }
});

// 更新推文排序（需认证）
app.put('/api/posts/:id/order', authenticateAdmin, (req, res) => {
    const data = readData();
    const post = (data.posts || []).find(p => p.id == req.params.id);

    if (post) {
        const newOrder = req.body.order;
        if (newOrder === undefined) {
            return res.json({ success: false, message: '缺少order参数' });
        }
        post.order = newOrder;
        post.updatedAt = new Date().toISOString();
        saveData(data);
        res.json({ success: true, data: { post } });
    } else {
        res.json({ success: false, message: '推文不存在' });
    }
});

// 上传推文封面图片（需认证）
app.post('/api/posts/cover/upload', authenticateAdmin, uploadPost.single('image'), (req, res) => {
    if (!req.file) {
        return res.json({ success: false, message: '请选择要上传的图片' });
    }

    const imagePath = '/uploads/posts/' + req.file.filename;

    res.json({
        success: true,
        data: { imagePath: imagePath }
    });
});

// 上传推文正文图片（富文本编辑器，需认证）
app.post('/api/posts/content/upload', authenticateAdmin, uploadPost.single('image'), (req, res) => {
    if (!req.file) {
        return res.json({ success: false, message: '请选择要上传的图片' });
    }

    const imagePath = '/uploads/posts/' + req.file.filename;

    // TinyMCE期望的响应格式
    res.json({
        success: true,
        data: {
            location: imagePath
        }
    });
});

// 删除推文图片（需认证）
app.delete('/api/posts/images/:filename', authenticateAdmin, (req, res) => {
    const filename = req.params.filename;
    const imagePath = path.join(__dirname, 'public', 'uploads', 'posts', filename);

    if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        res.json({ success: true, message: '图片已删除' });
    } else {
        res.json({ success: false, message: '图片不存在' });
    }
});

// SPA路由支持，用于推文详情页面
app.get('/post/*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 登录
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin123') {
        res.json({
            success: true,
            data: {
                user: { id: 1, username: 'admin', name: '管理员' },
                token: 'mock-token-' + Date.now()
            }
        });
    } else {
        res.json({ success: false, message: '用户名或密码错误' });
    }
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
    console.log('按 Ctrl+C 停止服务器');
});
