class EnergyFactoryDefense {
    constructor() {
        this.gridSize = 16;
        this.cellSize = 50;
        this.gold = 100;
        this.energy = 0;
        this.health = 100;
        this.maxHealth = 100;
        this.wave = 0;
        this.gameRunning = false;
        this.waveInProgress = false;
        this.enemies = [];
        this.projectiles = [];
        this.buildings = new Map();
        this.selectedBuilding = null;
        this.selectedCell = null;
        this.lastUpdate = 0;
        this.energyTimer = 0;
        this.attackTimers = new Map();
        
        this.path = [
            {x: 0, y: 7}, {x: 1, y: 7}, {x: 2, y: 7}, {x: 3, y: 7},
            {x: 3, y: 6}, {x: 3, y: 5}, {x: 3, y: 4},
            {x: 4, y: 4}, {x: 5, y: 4}, {x: 6, y: 4}, {x: 7, y: 4},
            {x: 7, y: 5}, {x: 7, y: 6}, {x: 7, y: 7}, {x: 7, y: 8}, {x: 7, y: 9},
            {x: 8, y: 9}, {x: 9, y: 9}, {x: 10, y: 9},
            {x: 10, y: 8}, {x: 10, y: 7}, {x: 10, y: 6},
            {x: 11, y: 6}, {x: 12, y: 6}, {x: 13, y: 6}, {x: 14, y: 6}, {x: 15, y: 6}
        ];
        
        this.spawnPoint = this.path[0];
        this.corePoint = this.path[this.path.length - 1];
        
        this.buildingTypes = {
            generator: {
                name: '发电机',
                icon: '🔋',
                cost: 50,
                energyOutput: 5,
                upgradeCost: 30,
                maxLevel: 3,
                description: '持续产生能量'
            },
            conveyor: {
                name: '传送带',
                icon: '➡️',
                cost: 20,
                upgradeCost: 15,
                maxLevel: 3,
                description: '传输能量到相邻建筑'
            },
            turret: {
                name: '机枪塔',
                icon: '🔫',
                cost: 30,
                damage: 10,
                range: 2,
                fireRate: 500,
                upgradeCost: 20,
                maxLevel: 3,
                description: '快速攻击单个敌人'
            },
            laser: {
                name: '激光塔',
                icon: '🔴',
                cost: 80,
                damage: 25,
                range: 3,
                fireRate: 800,
                upgradeCost: 50,
                maxLevel: 3,
                description: '高伤害远程攻击'
            },
            missile: {
                name: '导弹塔',
                icon: '🚀',
                cost: 120,
                damage: 50,
                range: 4,
                fireRate: 1500,
                splashRadius: 1,
                upgradeCost: 75,
                maxLevel: 3,
                description: '范围伤害攻击'
            }
        };
        
        this.enemyTypes = {
            basic: {
                name: '基础敌人',
                icon: '👾',
                health: 30,
                speed: 1,
                reward: 10,
                color: '#ff3366'
            },
            fast: {
                name: '快速敌人',
                icon: '⚡',
                health: 20,
                speed: 2,
                reward: 15,
                color: '#ffcc00'
            },
            tank: {
                name: '重型敌人',
                icon: '🛡️',
                health: 100,
                speed: 0.5,
                reward: 30,
                color: '#9966ff'
            },
            boss: {
                name: 'Boss',
                icon: '💀',
                health: 300,
                speed: 0.3,
                reward: 100,
                color: '#ff0066'
            }
        };
        
        this.init();
    }
    
    init() {
        this.createGrid();
        this.bindEvents();
        this.updateUI();
    }
    
    createGrid() {
        const gridContainer = document.getElementById('gameGrid');
        gridContainer.innerHTML = '';
        gridContainer.style.gridTemplateColumns = `repeat(${this.gridSize}, ${this.cellSize}px)`;
        gridContainer.style.gridTemplateRows = `repeat(${this.gridSize}, ${this.cellSize}px)`;
        
        for (let y = 0; y < this.gridSize; y++) {
            for (let x = 0; x < this.gridSize; x++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell';
                cell.dataset.x = x;
                cell.dataset.y = y;
                
                if (x === this.spawnPoint.x && y === this.spawnPoint.y) {
                    cell.classList.add('spawn');
                    cell.innerHTML = '<span style="font-size: 24px;">🚪</span>';
                } else if (x === this.corePoint.x && y === this.corePoint.y) {
                    cell.classList.add('core');
                    cell.innerHTML = '<span style="font-size: 24px;">💎</span>';
                } else if (this.isPath(x, y)) {
                    cell.classList.add('path');
                }
                
                gridContainer.appendChild(cell);
            }
        }
    }
    
    isPath(x, y) {
        return this.path.some(p => p.x === x && p.y === y);
    }
    
    getPathIndex(x, y) {
        return this.path.findIndex(p => p.x === x && p.y === y);
    }
    
    bindEvents() {
        document.getElementById('startGame').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('startWave').addEventListener('click', () => {
            this.startNextWave();
        });
        
        document.getElementById('restartGame').addEventListener('click', () => {
            this.restartGame();
        });
        
        document.getElementById('restartGame2').addEventListener('click', () => {
            this.restartGame();
        });
        
        document.getElementById('closeDetail').addEventListener('click', () => {
            this.closeDetailPanel();
        });
        
        document.getElementById('upgradeBtn').addEventListener('click', () => {
            this.upgradeBuilding();
        });
        
        document.getElementById('demolishBtn').addEventListener('click', () => {
            this.demolishBuilding();
        });
        
        document.querySelectorAll('.building-card').forEach(card => {
            card.addEventListener('click', (e) => {
                this.selectBuildingType(card.dataset.building);
            });
        });
        
        document.getElementById('gameGrid').addEventListener('click', (e) => {
            const cell = e.target.closest('.grid-cell');
            if (cell) {
                const x = parseInt(cell.dataset.x);
                const y = parseInt(cell.dataset.y);
                this.handleCellClick(x, y, cell);
            }
        });
    }
    
    selectBuildingType(type) {
        document.querySelectorAll('.building-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        if (this.selectedBuilding === type) {
            this.selectedBuilding = null;
        } else {
            this.selectedBuilding = type;
            const card = document.querySelector(`.building-card[data-building="${type}"]`);
            if (card) {
                card.classList.add('selected');
            }
        }
    }
    
    handleCellClick(x, y, cell) {
        const key = `${x},${y}`;
        const building = this.buildings.get(key);
        
        if (building) {
            this.selectBuilding(x, y, building);
        } else if (this.selectedBuilding && !this.isPath(x, y)) {
            this.placeBuilding(x, y, this.selectedBuilding);
        }
    }
    
    selectBuilding(x, y, building) {
        this.selectedCell = { x, y };
        
        document.querySelectorAll('.grid-cell.selected-building').forEach(cell => {
            cell.classList.remove('selected-building');
        });
        
        const cell = document.querySelector(`.grid-cell[data-x="${x}"][data-y="${y}"]`);
        if (cell) {
            cell.classList.add('selected-building');
        }
        
        this.showDetailPanel(building);
    }
    
    showDetailPanel(building) {
        const panel = document.getElementById('detailPanel');
        const content = document.getElementById('detailContent');
        const type = this.buildingTypes[building.type];
        
        let statsHtml = `
            <div class="building-detail">
                <div class="detail-icon">${type.icon}</div>
                <div class="detail-name">${type.name}</div>
                <div class="detail-level">等级 ${building.level} / ${type.maxLevel}</div>
                <div class="detail-stats">
        `;
        
        if (building.type === 'generator') {
            const output = type.energyOutput * building.level;
            statsHtml += `
                <div class="stat-item">
                    <span class="stat-label">能量产出</span>
                    <span class="stat-value">${output}/秒</span>
                </div>
            `;
        } else if (building.type === 'turret' || building.type === 'laser' || building.type === 'missile') {
            const damage = Math.floor(type.damage * (1 + (building.level - 1) * 0.5));
            const range = type.range + (building.level - 1) * 0.5;
            statsHtml += `
                <div class="stat-item">
                    <span class="stat-label">伤害</span>
                    <span class="stat-value">${damage}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">射程</span>
                    <span class="stat-value">${range.toFixed(1)} 格</span>
                </div>
            `;
        }
        
        const upgradeCost = type.upgradeCost * building.level;
        if (building.level < type.maxLevel) {
            statsHtml += `
                <div class="stat-item">
                    <span class="stat-label">升级费用</span>
                    <span class="stat-value">💰 ${upgradeCost}</span>
                </div>
            `;
        } else {
            statsHtml += `
                <div class="stat-item">
                    <span class="stat-label">状态</span>
                    <span class="stat-value">已满级</span>
                </div>
            `;
        }
        
        statsHtml += `
                </div>
            </div>
        `;
        
        content.innerHTML = statsHtml;
        
        const upgradeBtn = document.getElementById('upgradeBtn');
        if (building.level >= type.maxLevel) {
            upgradeBtn.disabled = true;
            upgradeBtn.textContent = '已满级';
        } else {
            upgradeBtn.disabled = false;
            upgradeBtn.textContent = `升级 (💰${upgradeCost})`;
        }
        
        const demolishBtn = document.getElementById('demolishBtn');
        const refund = Math.floor(type.cost * 0.5);
        demolishBtn.textContent = `拆除 (+💰${refund})`;
        
        panel.classList.add('visible');
    }
    
    closeDetailPanel() {
        const panel = document.getElementById('detailPanel');
        panel.classList.remove('visible');
        
        document.querySelectorAll('.grid-cell.selected-building').forEach(cell => {
            cell.classList.remove('selected-building');
        });
        
        this.selectedCell = null;
    }
    
    placeBuilding(x, y, type) {
        const buildingType = this.buildingTypes[type];
        
        if (this.gold < buildingType.cost) {
            this.showMessage('金币不足！');
            return;
        }
        
        const key = `${x},${y}`;
        if (this.buildings.has(key)) {
            return;
        }
        
        this.gold -= buildingType.cost;
        
        const building = {
            type: type,
            level: 1,
            x: x,
            y: y
        };
        
        this.buildings.set(key, building);
        
        const cell = document.querySelector(`.grid-cell[data-x="${x}"][data-y="${y}"]`);
        if (cell) {
            cell.classList.add('occupied', 'has-building');
            
            const buildingDiv = document.createElement('div');
            buildingDiv.className = `building ${type}`;
            buildingDiv.textContent = buildingType.icon;
            buildingDiv.dataset.x = x;
            buildingDiv.dataset.y = y;
            
            if (type === 'conveyor') {
                const energyFlow = document.createElement('div');
                energyFlow.className = 'energy-flow';
                buildingDiv.appendChild(energyFlow);
            }
            
            cell.appendChild(buildingDiv);
        }
        
        this.updateUI();
    }
    
    upgradeBuilding() {
        if (!this.selectedCell) return;
        
        const key = `${this.selectedCell.x},${this.selectedCell.y}`;
        const building = this.buildings.get(key);
        if (!building) return;
        
        const type = this.buildingTypes[building.type];
        if (building.level >= type.maxLevel) return;
        
        const cost = type.upgradeCost * building.level;
        if (this.gold < cost) {
            this.showMessage('金币不足！');
            return;
        }
        
        this.gold -= cost;
        building.level++;
        
        this.showDetailPanel(building);
        this.updateUI();
    }
    
    demolishBuilding() {
        if (!this.selectedCell) return;
        
        const key = `${this.selectedCell.x},${this.selectedCell.y}`;
        const building = this.buildings.get(key);
        if (!building) return;
        
        const type = this.buildingTypes[building.type];
        const refund = Math.floor(type.cost * 0.5);
        this.gold += refund;
        
        this.buildings.delete(key);
        
        const cell = document.querySelector(`.grid-cell[data-x="${this.selectedCell.x}"][data-y="${this.selectedCell.y}"]`);
        if (cell) {
            cell.classList.remove('occupied', 'has-building', 'selected-building');
            const buildingDiv = cell.querySelector('.building');
            if (buildingDiv) {
                buildingDiv.remove();
            }
        }
        
        this.closeDetailPanel();
        this.updateUI();
    }
    
    showMessage(text) {
        const message = document.createElement('div');
        message.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(255, 51, 102, 0.9);
            color: white;
            padding: 16px 32px;
            border-radius: 8px;
            font-weight: 600;
            z-index: 1000;
            animation: fadeOut 2s forwards;
        `;
        message.textContent = text;
        document.body.appendChild(message);
        
        setTimeout(() => message.remove(), 2000);
    }
    
    startGame() {
        document.getElementById('gameOverlay').style.display = 'none';
        this.gameRunning = true;
        this.lastUpdate = performance.now();
        this.gameLoop();
    }
    
    restartGame() {
        this.gold = 100;
        this.energy = 0;
        this.health = 100;
        this.wave = 0;
        this.enemies = [];
        this.projectiles = [];
        this.buildings.clear();
        this.selectedBuilding = null;
        this.selectedCell = null;
        this.waveInProgress = false;
        this.attackTimers.clear();
        
        const entitiesContainer = document.getElementById('entitiesContainer');
        entitiesContainer.innerHTML = '';
        
        document.getElementById('victoryOverlay').style.display = 'none';
        document.getElementById('defeatOverlay').style.display = 'none';
        
        this.createGrid();
        this.updateUI();
        this.closeDetailPanel();
        
        document.querySelectorAll('.building-card').forEach(card => {
            card.classList.remove('selected');
        });
    }
    
    startNextWave() {
        if (this.waveInProgress) return;
        
        this.wave++;
        this.waveInProgress = true;
        this.spawnWave();
        this.updateUI();
    }
    
    spawnWave() {
        const enemiesConfig = this.getWaveConfig(this.wave);
        
        enemiesConfig.forEach((config, index) => {
            setTimeout(() => {
                this.spawnEnemy(config.type);
            }, index * config.delay);
        });
    }
    
    getWaveConfig(wave) {
        const configs = [];
        
        if (wave <= 3) {
            for (let i = 0; i < 5 + wave * 2; i++) {
                configs.push({ type: 'basic', delay: 800 });
            }
        } else if (wave <= 6) {
            for (let i = 0; i < 4 + wave; i++) {
                configs.push({ type: 'basic', delay: 700 });
            }
            for (let i = 0; i < wave - 2; i++) {
                configs.push({ type: 'fast', delay: 600 });
            }
        } else if (wave <= 9) {
            for (let i = 0; i < 6 + wave; i++) {
                configs.push({ type: 'basic', delay: 600 });
            }
            for (let i = 0; i < wave - 4; i++) {
                configs.push({ type: 'fast', delay: 500 });
            }
            for (let i = 0; i < wave - 5; i++) {
                configs.push({ type: 'tank', delay: 1000 });
            }
        } else {
            for (let i = 0; i < 8 + wave; i++) {
                configs.push({ type: 'basic', delay: 500 });
            }
            for (let i = 0; i < wave - 2; i++) {
                configs.push({ type: 'fast', delay: 400 });
            }
            for (let i = 0; i < wave - 4; i++) {
                configs.push({ type: 'tank', delay: 800 });
            }
            if (wave % 5 === 0) {
                configs.push({ type: 'boss', delay: 2000 });
            }
        }
        
        return configs;
    }
    
    spawnEnemy(type) {
        const enemyType = this.enemyTypes[type];
        const enemy = {
            type: type,
            health: enemyType.health * (1 + this.wave * 0.1),
            maxHealth: enemyType.health * (1 + this.wave * 0.1),
            speed: enemyType.speed,
            reward: enemyType.reward,
            pathIndex: 0,
            progress: 0,
            x: this.spawnPoint.x,
            y: this.spawnPoint.y
        };
        
        this.enemies.push(enemy);
        this.createEnemyElement(enemy);
    }
    
    createEnemyElement(enemy) {
        const enemyType = this.enemyTypes[enemy.type];
        const container = document.getElementById('entitiesContainer');
        
        const enemyDiv = document.createElement('div');
        enemyDiv.className = 'enemy';
        enemyDiv.style.background = enemyType.color;
        enemyDiv.textContent = enemyType.icon;
        
        const healthBar = document.createElement('div');
        healthBar.className = 'health-bar';
        
        const healthFill = document.createElement('div');
        healthFill.className = 'health-fill';
        healthFill.style.width = '100%';
        
        healthBar.appendChild(healthFill);
        enemyDiv.appendChild(healthBar);
        
        enemy.element = enemyDiv;
        enemy.healthFill = healthFill;
        
        this.updateEnemyPosition(enemy);
        container.appendChild(enemyDiv);
    }
    
    updateEnemyPosition(enemy) {
        const gridOffsetX = (this.gridSize * this.cellSize) / -2;
        const gridOffsetY = (this.gridSize * this.cellSize) / -2;
        
        const x = gridOffsetX + enemy.x * this.cellSize + this.cellSize / 2 - 18;
        const y = gridOffsetY + enemy.y * this.cellSize + this.cellSize / 2 - 18;
        
        enemy.element.style.left = `${x}px`;
        enemy.element.style.top = `${y}px`;
    }
    
    gameLoop(timestamp = performance.now()) {
        if (!this.gameRunning) return;
        
        const deltaTime = timestamp - this.lastUpdate;
        this.lastUpdate = timestamp;
        
        this.update(deltaTime);
        this.render();
        
        requestAnimationFrame((t) => this.gameLoop(t));
    }
    
    update(deltaTime) {
        if (deltaTime > 100) deltaTime = 100;
        
        this.updateEnergyGeneration(deltaTime);
        this.updateEnemies(deltaTime);
        this.updateTurrets(deltaTime);
        this.updateProjectiles(deltaTime);
        this.checkWaveComplete();
        this.checkGameOver();
    }
    
    updateEnergyGeneration(deltaTime) {
        this.energyTimer += deltaTime;
        
        if (this.energyTimer >= 1000) {
            this.energyTimer -= 1000;
            
            let totalEnergy = 0;
            this.buildings.forEach(building => {
                if (building.type === 'generator') {
                    const type = this.buildingTypes.generator;
                    totalEnergy += type.energyOutput * building.level;
                }
            });
            
            if (totalEnergy > 0) {
                this.energy += totalEnergy;
                this.activateEnergyFlow();
                this.updateUI();
            }
        }
    }
    
    activateEnergyFlow() {
        this.buildings.forEach((building, key) => {
            if (building.type === 'conveyor' || building.type === 'generator') {
                const cell = document.querySelector(`.grid-cell[data-x="${building.x}"][data-y="${building.y}"]`);
                if (cell) {
                    const energyFlow = cell.querySelector('.energy-flow');
                    if (energyFlow) {
                        energyFlow.classList.add('active');
                        setTimeout(() => {
                            energyFlow.classList.remove('active');
                        }, 500);
                    }
                }
            }
        });
    }
    
    updateEnemies(deltaTime) {
        const enemiesToRemove = [];
        
        for (let i = 0; i < this.enemies.length; i++) {
            const enemy = this.enemies[i];
            
            if (enemy.pathIndex < this.path.length - 1) {
                const currentPos = this.path[enemy.pathIndex];
                const nextPos = this.path[enemy.pathIndex + 1];
                
                const moveDistance = (enemy.speed * deltaTime) / 1000;
                enemy.progress += moveDistance;
                
                if (enemy.progress >= 1) {
                    enemy.progress = 0;
                    enemy.pathIndex++;
                    
                    if (enemy.pathIndex < this.path.length) {
                        enemy.x = this.path[enemy.pathIndex].x;
                        enemy.y = this.path[enemy.pathIndex].y;
                    }
                } else {
                    enemy.x = currentPos.x + (nextPos.x - currentPos.x) * enemy.progress;
                    enemy.y = currentPos.y + (nextPos.y - currentPos.y) * enemy.progress;
                }
                
                this.updateEnemyPosition(enemy);
            } else {
                this.health -= 10;
                enemiesToRemove.push(i);
            }
        }
        
        for (let i = enemiesToRemove.length - 1; i >= 0; i--) {
            const index = enemiesToRemove[i];
            const enemy = this.enemies[index];
            if (enemy.element) {
                enemy.element.remove();
            }
            this.enemies.splice(index, 1);
        }
        
        this.updateUI();
    }
    
    updateTurrets(deltaTime) {
        this.buildings.forEach((building, key) => {
            if (building.type === 'turret' || building.type === 'laser' || building.type === 'missile') {
                const type = this.buildingTypes[building.type];
                const timerKey = key;
                
                if (!this.attackTimers.has(timerKey)) {
                    this.attackTimers.set(timerKey, 0);
                }
                
                let timer = this.attackTimers.get(timerKey);
                timer += deltaTime;
                
                if (timer >= type.fireRate) {
                    timer = 0;
                    
                    const range = type.range + (building.level - 1) * 0.5;
                    const damage = Math.floor(type.damage * (1 + (building.level - 1) * 0.5));
                    
                    let target = null;
                    let minDistance = Infinity;
                    
                    for (const enemy of this.enemies) {
                        const dx = enemy.x - building.x;
                        const dy = enemy.y - building.y;
                        const distance = Math.sqrt(dx * dx + dy * dy);
                        
                        if (distance <= range && distance < minDistance) {
                            minDistance = distance;
                            target = enemy;
                        }
                    }
                    
                    if (target) {
                        this.fireProjectile(building, target, damage, type);
                    }
                }
                
                this.attackTimers.set(timerKey, timer);
            }
        });
    }
    
    fireProjectile(building, target, damage, type) {
        const gridOffsetX = (this.gridSize * this.cellSize) / -2;
        const gridOffsetY = (this.gridSize * this.cellSize) / -2;
        
        const startX = gridOffsetX + building.x * this.cellSize + this.cellSize / 2;
        const startY = gridOffsetY + building.y * this.cellSize + this.cellSize / 2;
        
        const projectile = {
            x: startX,
            y: startY,
            target: target,
            damage: damage,
            type: building.type,
            speed: 500,
            splash: type.splashRadius || 0
        };
        
        this.projectiles.push(projectile);
        this.createProjectileElement(projectile);
    }
    
    createProjectileElement(projectile) {
        const container = document.getElementById('entitiesContainer');
        
        const projDiv = document.createElement('div');
        projDiv.className = `projectile ${projectile.type}`;
        projDiv.style.left = `${projectile.x - 4}px`;
        projDiv.style.top = `${projectile.y - 4}px`;
        
        projectile.element = projDiv;
        container.appendChild(projDiv);
    }
    
    updateProjectiles(deltaTime) {
        const projectilesToRemove = [];
        const gridOffsetX = (this.gridSize * this.cellSize) / -2;
        const gridOffsetY = (this.gridSize * this.cellSize) / -2;
        
        for (let i = 0; i < this.projectiles.length; i++) {
            const projectile = this.projectiles[i];
            
            if (!projectile.target || !this.enemies.includes(projectile.target)) {
                projectilesToRemove.push(i);
                continue;
            }
            
            const targetX = gridOffsetX + projectile.target.x * this.cellSize + this.cellSize / 2;
            const targetY = gridOffsetY + projectile.target.y * this.cellSize + this.cellSize / 2;
            
            const dx = targetX - projectile.x;
            const dy = targetY - projectile.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 10) {
                this.hitEnemy(projectile.target, projectile.damage);
                
                if (projectile.splash > 0) {
                    for (const enemy of this.enemies) {
                        if (enemy !== projectile.target) {
                            const ex = enemy.x - projectile.target.x;
                            const ey = enemy.y - projectile.target.y;
                            const dist = Math.sqrt(ex * ex + ey * ey);
                            
                            if (dist <= projectile.splash) {
                                this.hitEnemy(enemy, projectile.damage * 0.5);
                            }
                        }
                    }
                }
                
                projectilesToRemove.push(i);
            } else {
                const moveAmount = (projectile.speed * deltaTime) / 1000;
                projectile.x += (dx / distance) * moveAmount;
                projectile.y += (dy / distance) * moveAmount;
                
                if (projectile.element) {
                    projectile.element.style.left = `${projectile.x - 4}px`;
                    projectile.element.style.top = `${projectile.y - 4}px`;
                }
            }
        }
        
        for (let i = projectilesToRemove.length - 1; i >= 0; i--) {
            const index = projectilesToRemove[i];
            const projectile = this.projectiles[index];
            if (projectile.element) {
                projectile.element.remove();
            }
            this.projectiles.splice(index, 1);
        }
    }
    
    hitEnemy(enemy, damage) {
        enemy.health -= damage;
        
        if (enemy.healthFill) {
            const healthPercent = (enemy.health / enemy.maxHealth) * 100;
            enemy.healthFill.style.width = `${Math.max(0, healthPercent)}%`;
        }
        
        if (enemy.health <= 0) {
            this.gold += enemy.reward;
            
            const index = this.enemies.indexOf(enemy);
            if (index > -1) {
                if (enemy.element) {
                    enemy.element.remove();
                }
                this.enemies.splice(index, 1);
            }
            
            this.updateUI();
        }
    }
    
    checkWaveComplete() {
        if (this.waveInProgress && this.enemies.length === 0) {
            this.waveInProgress = false;
            
            const waveReward = 20 + this.wave * 10;
            this.gold += waveReward;
            
            this.updateUI();
            
            if (this.wave >= 15) {
                this.victory();
            }
        }
    }
    
    checkGameOver() {
        if (this.health <= 0) {
            this.defeat();
        }
    }
    
    victory() {
        this.gameRunning = false;
        document.getElementById('victoryStats').textContent = 
            `最终波次: ${this.wave} | 剩余金币: ${this.gold} | 剩余能量: ${this.energy}`;
        document.getElementById('victoryOverlay').style.display = 'flex';
    }
    
    defeat() {
        this.gameRunning = false;
        document.getElementById('defeatStats').textContent = 
            `到达波次: ${this.wave} | 剩余金币: ${this.gold} | 剩余能量: ${this.energy}`;
        document.getElementById('defeatOverlay').style.display = 'flex';
    }
    
    render() {
        // 渲染逻辑已经在各个update方法中处理
    }
    
    updateUI() {
        document.getElementById('gold').textContent = this.gold;
        document.getElementById('energy').textContent = this.energy;
        document.getElementById('health').textContent = Math.max(0, this.health);
        document.getElementById('wave').textContent = this.wave;
        
        const startWaveBtn = document.getElementById('startWave');
        if (this.waveInProgress) {
            startWaveBtn.disabled = true;
            startWaveBtn.textContent = `波次进行中 (敌人: ${this.enemies.length})`;
        } else {
            startWaveBtn.disabled = false;
            startWaveBtn.textContent = '开始下一波';
        }
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        0% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        70% { opacity: 1; }
        100% { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
    }
`;
document.head.appendChild(style);

const game = new EnergyFactoryDefense();
