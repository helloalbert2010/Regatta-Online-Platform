const { exec } = require('child_process');
const path = require('path');

console.log('正在重启服务器...');

// 杀死占用3000端口的进程
exec('netstat -ano | findstr :3000', (error, stdout, stderr) => {
    if (stdout) {
        const lines = stdout.split('\n');
        const pids = new Set();
        lines.forEach(line => {
            const parts = line.trim().split(/\s+/);
            if (parts.length >= 5) {
                const pid = parseInt(parts[parts.length - 1]);
                if (!isNaN(pid)) {
                    pids.add(pid);
                }
            }
        });

        pids.forEach(pid => {
            console.log(`杀死进程 ${pid}...`);
            exec(`taskkill /F /PID ${pid}`, () => {});
        });
    }

    // 等待2秒后启动新服务器
    setTimeout(() => {
        console.log('启动新服务器...');
        const server = require('child_process').spawn('node', ['server.js'], {
            cwd: __dirname,
            stdio: 'inherit',
            shell: true
        });

        server.on('error', (err) => {
            console.error('启动服务器失败:', err);
        });

        server.on('exit', (code) => {
            console.log(`服务器退出，代码: ${code}`);
        });

        console.log('服务器启动完成！');
    }, 2000);
});
