const fs = require('fs');
const data = JSON.parse(fs.readFileSync('./data.json', 'utf8'));

// 添加siteSettings配置（如果不存在）
if (!data.siteSettings) {
  data.siteSettings = {};
}

// 添加排名页面的Hero图片配置
if (!data.siteSettings.rankingsHeroImages) {
  data.siteSettings.rankingsHeroImages = {
    individual: '',   // 个人水手排名
    team: '',         // 龙骨船队排名
    standings: ''     // 赛事排行榜
  };
}

fs.writeFileSync('./data.json', JSON.stringify(data, null, 2), 'utf8');
console.log('已添加 rankingsHeroImages 配置');
