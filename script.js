// 核心配置
const CONFIG = {
    snowCount: 200,
    gravity: 0.5,
    wind: 0,
    mouseInteractionRadius: 100,
    colors: ['#ffffff', '#f0f0f0', '#e0e0e0'] // 雪花颜色变体
};

/**
 * 粒子系统管理器
 */
class ParticleSystem {
    constructor() {
        this.canvas = document.getElementById('particle-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.fireworks = [];
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.mouse = { x: -1000, y: -1000 };
        this.isSnowing = true;

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });
        
        // 点击触发烟花/光效
        window.addEventListener('click', (e) => {
            // 避免点击控制面板时触发
            if (e.target.closest('.panel') || e.target.closest('.decoration-item')) return;
            this.createExplosion(e.clientX, e.clientY);
        });

        // 初始化雪花
        for (let i = 0; i < CONFIG.snowCount; i++) {
            this.particles.push(new Snowflake(this.width, this.height));
        }

        this.animate();
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    }

    createExplosion(x, y) {
        const colors = ['#D42426', '#165B33', '#F8B229', '#ffffff'];
        for (let i = 0; i < 30; i++) {
            this.fireworks.push(new Sparkle(x, y, colors[Math.floor(Math.random() * colors.length)]));
        }
    }

    toggleSnow() {
        this.isSnowing = !this.isSnowing;
    }

    animate() {
        this.ctx.clearRect(0, 0, this.width, this.height);

        // 绘制雪花
        if (this.isSnowing) {
            this.particles.forEach(p => {
                p.update(this.mouse);
                p.draw(this.ctx);
            });
        }

        // 绘制烟花/光效
        for (let i = this.fireworks.length - 1; i >= 0; i--) {
            const p = this.fireworks[i];
            p.update();
            p.draw(this.ctx);
            if (p.life <= 0) {
                this.fireworks.splice(i, 1);
            }
        }

        requestAnimationFrame(() => this.animate());
    }
}

/**
 * 雪花类
 */
class Snowflake {
    constructor(w, h) {
        this.w = w;
        this.h = h;
        this.reset(true);
    }

    reset(initial = false) {
        this.x = Math.random() * this.w;
        this.y = initial ? Math.random() * this.h : -10;
        this.vx = (Math.random() - 0.5) * 0.5;
        this.vy = 1 + Math.random() * 2;
        this.radius = 1 + Math.random() * 3;
        this.alpha = 0.4 + Math.random() * 0.6;
        this.angle = Math.random() * Math.PI * 2;
    }

    update(mouse) {
        // 基础运动
        this.angle += 0.01;
        this.x += this.vx + Math.sin(this.angle) * 0.5; // 飘动效果
        this.y += this.vy;

        // 鼠标交互：斥力
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < CONFIG.mouseInteractionRadius) {
            const force = (CONFIG.mouseInteractionRadius - dist) / CONFIG.mouseInteractionRadius;
            const angle = Math.atan2(dy, dx);
            this.x += Math.cos(angle) * force * 5;
            this.y += Math.sin(angle) * force * 5;
        }

        // 边界检查
        if (this.y > this.h || this.x < -20 || this.x > this.w + 20) {
            this.reset();
        }
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${this.alpha})`;
        ctx.fill();
    }
}

/**
 * 点击特效类 (烟花/火花)
 */
class Sparkle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5 + 2;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = 1.0;
        this.decay = 0.02 + Math.random() * 0.03;
        this.gravity = 0.1;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.life -= this.decay;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2 + this.life * 3, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.life;
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }
}

/**
 * 拖拽功能管理器
 */
class DragManager {
    constructor() {
        this.sources = document.querySelectorAll('.decoration-item');
        this.dropZone = document.getElementById('tree-drop-zone');
        this.placedContainer = document.getElementById('placed-decorations');
        
        this.init();
    }

    init() {
        // 设置源元素
        this.sources.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', item.dataset.type);
                e.dataTransfer.setData('text/emoji', item.textContent);
                e.dataTransfer.effectAllowed = 'copy';
            });
        });

        // 设置放置区域
        this.dropZone.addEventListener('dragover', (e) => {
            e.preventDefault(); // 允许放置
            e.dataTransfer.dropEffect = 'copy';
        });

        this.dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            const type = e.dataTransfer.getData('text/plain');
            const emoji = e.dataTransfer.getData('text/emoji');
            
            if (type && emoji) {
                this.createDecoration(emoji, e.clientX, e.clientY);
            }
        });
    }

    createDecoration(emoji, clientX, clientY) {
        const rect = this.dropZone.getBoundingClientRect();
        
        // 计算相对于容器的坐标
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        const el = document.createElement('div');
        el.className = 'placed-item';
        el.textContent = emoji;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;

        // 点击移除功能
        el.addEventListener('click', (e) => {
            e.stopPropagation(); // 防止触发背景烟花
            // 简单的移除动画
            el.style.transform = 'translate(-50%, -50%) scale(1.5)';
            el.style.opacity = '0';
            el.style.transition = 'all 0.3s';
            setTimeout(() => el.remove(), 300);
        });

        // 允许二次拖拽 (简单实现：移除旧的，开始新的拖拽流，这里暂仅支持移除)
        // 若要支持二次拖拽，需要更复杂的逻辑，这里简化为点击移除

        this.placedContainer.appendChild(el);
        
        // 播放轻微的放置音效 (可选，这里仅做视觉反馈)
    }
}

/**
 * 音频管理器
 */
class AudioManager {
    constructor() {
        this.audio = document.getElementById('bg-music');
        this.btn = document.getElementById('music-btn');
        this.isPlaying = false;
        
        this.init();
    }

    init() {
        this.btn.addEventListener('click', () => {
            if (this.isPlaying) {
                this.audio.pause();
                this.btn.textContent = '🎵 播放音乐';
                this.btn.classList.remove('playing');
            } else {
                this.audio.play().catch(e => {
                    console.log("Audio play failed (interaction required):", e);
                    alert("请点击页面任意位置以启用音频播放权限");
                });
                this.btn.textContent = '⏸ 暂停音乐';
                this.btn.classList.add('playing');
            }
            this.isPlaying = !this.isPlaying;
        });
    }
}

// 主入口
document.addEventListener('DOMContentLoaded', () => {
    const particles = new ParticleSystem();
    const dragger = new DragManager();
    const audio = new AudioManager();

    // 雪花开关按钮
    document.getElementById('snow-btn').addEventListener('click', (e) => {
        particles.toggleSnow();
        const btn = e.target;
        btn.textContent = particles.isSnowing ? '❄️ 雪花开关' : '🚫 雪花暂停';
    });
});
