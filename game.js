const BUILDING_STATES = {
    IDLE: 'idle',
    POWERED: 'powered',
    UNPOWERED: 'unpowered',
    ATTACKING: 'attacking',
    OVERHEATED: 'overheated',
    COOLING: 'cooling',
    UPGRADING: 'upgrading'
};

const ENEMY_SPECIALS = {
    SHIELD: 'shield',
    DASH: 'dash',
    SPLIT: 'split',
    BOSS: 'boss'
};

class EnergyFactoryDefense {
    constructor() {
        this.gridSize = 16;
        this.cellSize = 50;
        this.gold = 150;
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
        this.heatMaps = new Map();
        this.coolTimers = new Map();
        this.poweredBuildings = new Set();
        this.bossInterference = new Map();
        this.upgradingBuildings = new Map();
        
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
                upgradeCost: 35,
                maxLevel: 3,
                description: '产生能量并作为能源起点',
                heatPerSecond: 0
            },
            conveyor: {
                name: '传送带',
                icon: '➡️',
                cost: 20,
                upgradeCost: 15,
                maxLevel: 3,
                description: '传输能量链路',
                heatPerSecond: 0
            },
            turret: {
                name: '机枪塔',
                icon: '🔫',
                cost: 35,
                damage: 12,
                range: 2.5,
                fireRate: 400,
                upgradeCost: 25,
                maxLevel: 3,
                description: '快速攻击，易过热',
                heatPerSecond: 15,
                maxHeat: 100,
                coolRate: 20
            },
            laser: {
                name: '激光塔',
                icon: '🔴',
                cost: 90,
                damage: 30,
                range: 3.5,
                fireRate: 700,
                upgradeCost: 55,
                maxLevel: 3,
                description: '高伤害，中等过热快',
                heatPerSecond: 25,
                maxHeat: 100,
                coolRate: 15
            },
            missile: {
                name: '导弹塔',
                icon: '🚀',
                cost: 130,
                damage: 60,
                range: 4.5,
                fireRate: 1400,
                splashRadius: 1.2,
                upgradeCost: 80,
                maxLevel: 3,
                description: '范围伤害，不易过热',
                heatPerSecond: 10,
                maxHeat: 100,
                coolRate: 25
            }
        };
        
        this.enemyTypes = {
            basic: {
                name: '基础敌人',
                icon: '👾',
                health: 35,
                speed: 1,
                reward: 12,
                color: '#ff3366',
                special: null
            },
            fast: {
                name: '快速敌人',
                icon: '⚡',
                health: 25,
                speed: 2,
                reward: 18,
                color: '#ffcc00',
                special: null
            },
            shield: {
                name: '护盾怪',
                icon: '🛡️',
                health: 45,
                speed: 0.8,
                reward: 25,
                color: '#00ccff',
                special: ENEMY_SPECIALS.SHIELD,
                shieldHealth: 30
            },
            dash: {
                name: '冲刺怪',
                icon: '💨',
                health: 30,
                speed: 1.2,
                reward: 22,
                color: '#ff66cc',
                special: ENEMY_SPECIALS.DASH,
                dashInterval: 2500,
                dashDuration: 800,
                dashMultiplier: 3
            },
            split: {
                name: '分裂怪',
                icon: '💚',
                health: 60,
                speed: 0.7,
                reward: 30,
                color: '#66ff66',
                special: ENEMY_SPECIALS.SPLIT,
                splitCount: 2
            },
            tank: {
                name: '重型敌人',
                icon: '🗿',
                health: 120,
                speed: 0.5,
                reward: 35,
                color: '#9966ff',
                special: null
            },
            boss: {
                name: 'Boss',
                icon: '💀',
                health: 400,
                speed: 0.35,
                reward: 150,
                color: '#ff0066',
                special: ENEMY_SPECIALS.BOSS,
                interferenceRadius: 3,
                interferenceInterval: 3000,
                interferenceDuration: 2000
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
        const key = `${building.x},${building.y}`;
        const isPowered = this.poweredBuildings.has(key);
        const isUpgrading = this.upgradingBuildings.has(key);
        const heat = this.heatMaps.get(key) || 0;
        const state = building.state || BUILDING_STATES.IDLE;
        
        let stateText = '待机';
        let stateColor = '#8892a0';
        
        if (isUpgrading) {
            stateText = '升级中';
            stateColor = '#ffcc00';
        } else if (!isPowered && (building.type === 'turret' || building.type === 'laser' || building.type === 'missile')) {
            stateText = '缺电';
            stateColor = '#ff3366';
        } else if (state === BUILDING_STATES.OVERHEATED) {
            stateText = '过热';
            stateColor = '#ff6600';
        } else if (state === BUILDING_STATES.COOLING) {
            stateText = '冷却中';
            stateColor = '#ffcc00';
        } else if (state === BUILDING_STATES.ATTACKING) {
            stateText = '攻击中';
            stateColor = '#00ff88';
        } else if (isPowered) {
            stateText = '已供电';
            stateColor = '#00d4ff';
        }
        
        let statsHtml = `
            <div class="building-detail">
                <div class="detail-icon" style="opacity: ${isPowered || building.type === 'generator' || building.type === 'conveyor' ? '1' : '0.5'}">${type.icon}</div>
                <div class="detail-name">${type.name}</div>
                <div class="detail-level">等级 ${building.level} / ${type.maxLevel}</div>
                <div class="detail-status" style="color: ${stateColor}; font-weight: 600; text-align: center;">${stateText}</div>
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
                <div class="stat-item">
                    <span class="stat-label">供电状态</span>
                    <span class="stat-value" style="color: ${isPowered ? '#00ff88' : '#ff3366'}">${isPowered ? '✓ 正常' : '✗ 断电'}</span>
                </div>
            `;
            
            if (type.heatPerSecond > 0) {
                const heatPercent = (heat / type.maxHeat) * 100;
                const heatColor = heat > 70 ? '#ff3366' : heat > 40 ? '#ffcc00' : '#00ff88';
                
                statsHtml += `
                    <div class="stat-item" style="flex-direction: column; gap: 8px;">
                        <div style="display: flex; justify-content: space-between; width: 100%;">
                            <span class="stat-label">过热值</span>
                            <span class="stat-value" style="color: ${heatColor}">${Math.floor(heat)} / ${type.maxHeat}</span>
                        </div>
                        <div style="width: 100%; height: 8px; background: rgba(0,0,0,0.5); border-radius: 4px; overflow: hidden;">
                            <div style="width: ${heatPercent}%; height: 100%; background: ${heatColor}; transition: width 0.2s;"></div>
                        </div>
                    </div>
                `;
            }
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
        if (isUpgrading) {
            upgradeBtn.disabled = true;
            const progress = this.upgradingBuildings.get(key);
            upgradeBtn.textContent = `升级中... ${Math.floor(progress)}%`;
        } else if (building.level >= type.maxLevel) {
            upgradeBtn.disabled = true;
            upgradeBtn.textContent = '已满级';
        } else {
            upgradeBtn.disabled = false;
            upgradeBtn.textContent = `升级 (💰${upgradeCost})`;
        }
        
        const demolishBtn = document.getElementById('demolishBtn');
        const refund = Math.floor(type.cost * 0.5);
        demolishBtn.textContent = `拆除 (+💰${refund})`;
        demolishBtn.disabled = isUpgrading;
        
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
            y: y,
            state: BUILDING_STATES.IDLE
        };
        
        this.buildings.set(key, building);
        this.heatMaps.set(key, 0);
        
        const cell = document.querySelector(`.grid-cell[data-x="${x}"][data-y="${y}"]`);
        if (cell) {
            cell.classList.add('occupied', 'has-building');
            
            const buildingDiv = document.createElement('div');
            buildingDiv.className = `building ${type}`;
            buildingDiv.textContent = buildingType.icon;
            buildingDiv.dataset.x = x;
            buildingDiv.dataset.y = y;
            
            const energyFlow = document.createElement('div');
            energyFlow.className = 'energy-flow';
            buildingDiv.appendChild(energyFlow);
            
            cell.appendChild(buildingDiv);
        }
        
        this.updatePowerNetwork();
        this.updateUI();
    }
    
    upgradeBuilding() {
        if (!this.selectedCell) return;
        
        const key = `${this.selectedCell.x},${this.selectedCell.y}`;
        const building = this.buildings.get(key);
        if (!building) return;
        
        if (this.upgradingBuildings.has(key)) return;
        
        const type = this.buildingTypes[building.type];
        if (building.level >= type.maxLevel) return;
        
        const cost = type.upgradeCost * building.level;
        if (this.gold < cost) {
            this.showMessage('金币不足！');
            return;
        }
        
        this.gold -= cost;
        this.upgradingBuildings.set(key, 0);
        building.state = BUILDING_STATES.UPGRADING;
        
        const cell = document.querySelector(`.grid-cell[data-x="${building.x}"][data-y="${building.y}"]`);
        if (cell) cell.classList.add('upgrading');
        
        this.showDetailPanel(building);
        this.updateUI();
    }
    
    demolishBuilding() {
        if (!this.selectedCell) return;
        
        const key = `${this.selectedCell.x},${this.selectedCell.y}`;
        const building = this.buildings.get(key);
        if (!building) return;
        
        if (this.upgradingBuildings.has(key)) return;
        
        const type = this.buildingTypes[building.type];
        const refund = Math.floor(type.cost * 0.5);
        this.gold += refund;
        
        this.buildings.delete(key);
        this.heatMaps.delete(key);
        this.attackTimers.delete(key);
        this.coolTimers.delete(key);
        this.poweredBuildings.delete(key);
        
        const cell = document.querySelector(`.grid-cell[data-x="${this.selectedCell.x}"][data-y="${this.selectedCell.y}"]`);
        if (cell) {
            cell.classList.remove('occupied', 'has-building', 'selected-building', 'upgrading', 'powered', 'unpowered', 'overheated');
            const buildingDiv = cell.querySelector('.building');
            if (buildingDiv) {
                buildingDiv.remove();
            }
        }
        
        this.updatePowerNetwork();
        this.closeDetailPanel();
        this.updateUI();
    }
    
    updatePowerNetwork() {
        this.poweredBuildings.clear();
        
        const generators = [];
        this.buildings.forEach((building, key) => {
            if (building.type === 'generator') {
                generators.push({ building, key });
            }
        });
        
        const visited = new Set();
        const queue = [...generators];
        
        generators.forEach(({ building, key }) => {
            visited.add(key);
            this.poweredBuildings.add(key);
        });
        
        while (queue.length > 0) {
            const { building: current, key: currentKey } = queue.shift();
            
            const neighbors = [
                { x: current.x - 1, y: current.y },
                { x: current.x + 1, y: current.y },
                { x: current.x, y: current.y - 1 },
                { x: current.x, y: current.y + 1 }
            ];
            
            for (const neighbor of neighbors) {
                const neighborKey = `${neighbor.x},${neighbor.y}`;
                
                if (visited.has(neighborKey)) continue;
                
                const neighborBuilding = this.buildings.get(neighborKey);
                if (!neighborBuilding) continue;
                
                const isInterfered = this.bossInterference.has(neighborKey);
                if (isInterfered && neighborBuilding.type === 'conveyor') continue;
                
                if (neighborBuilding.type === 'conveyor') {
                    visited.add(neighborKey);
                    this.poweredBuildings.add(neighborKey);
                    queue.push({ building: neighborBuilding, key: neighborKey });
                } else if (neighborBuilding.type === 'turret' || 
                           neighborBuilding.type === 'laser' || 
                           neighborBuilding.type === 'missile') {
                    visited.add(neighborKey);
                    this.poweredBuildings.add(neighborKey);
                }
            }
        }
        
        this.updateBuildingVisuals();
    }
    
    updateBuildingVisuals() {
        this.buildings.forEach((building, key) => {
            const cell = document.querySelector(`.grid-cell[data-x="${building.x}"][data-y="${building.y}"]`);
            if (!cell) return;
            
            const isPowered = this.poweredBuildings.has(key);
            const isInterfered = this.bossInterference.has(key);
            const heat = this.heatMaps.get(key) || 0;
            const type = this.buildingTypes[building.type];
            
            cell.classList.remove('powered', 'unpowered', 'overheated', 'interfered');
            
            if (isInterfered && building.type === 'conveyor') {
                cell.classList.add('interfered');
                const buildingDiv = cell.querySelector('.building');
                if (buildingDiv) buildingDiv.style.opacity = '0.3';
            } else if (building.type === 'generator' || building.type === 'conveyor') {
                cell.classList.add('powered');
                const buildingDiv = cell.querySelector('.building');
                if (buildingDiv) buildingDiv.style.opacity = '1';
            } else if (isPowered) {
                cell.classList.add('powered');
                const buildingDiv = cell.querySelector('.building');
                if (buildingDiv) buildingDiv.style.opacity = '1';
                
                if (type.maxHeat && heat >= type.maxHeat) {
                    cell.classList.add('overheated');
                }
            } else {
                cell.classList.add('unpowered');
                const buildingDiv = cell.querySelector('.building');
                if (buildingDiv) buildingDiv.style.opacity = '0.4';
            }
        });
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
        this.gold = 150;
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
        this.heatMaps.clear();
        this.coolTimers.clear();
        this.poweredBuildings.clear();
        this.bossInterference.clear();
        this.upgradingBuildings.clear();
        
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
                if (this.gameRunning) {
                    this.spawnEnemy(config.type, config.modifiers || {});
                }
            }, index * config.delay);
        });
    }
    
    getWaveConfig(wave) {
        const configs = [];
        
        const baseCount = Math.floor(5 + wave * 1.5);
        const healthMult = 1 + wave * 0.15;
        const speedMult = 1 + wave * 0.04;
        
        if (wave <= 3) {
            for (let i = 0; i < baseCount; i++) {
                configs.push({ 
                    type: 'basic', 
                    delay: 800,
                    modifiers: { healthMult, speedMult }
                });
            }
        } else if (wave <= 5) {
            for (let i = 0; i < Math.floor(baseCount * 0.6); i++) {
                configs.push({ 
                    type: 'basic', 
                    delay: 700,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.8); i++) {
                configs.push({ 
                    type: 'fast', 
                    delay: 500,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.5); i++) {
                configs.push({ 
                    type: 'shield', 
                    delay: 900,
                    modifiers: { healthMult, speedMult }
                });
            }
            configs.push({ 
                type: 'boss', 
                delay: 2500,
                modifiers: { healthMult: healthMult * 1.2, speedMult }
            });
        } else if (wave <= 7) {
            for (let i = 0; i < Math.floor(baseCount * 0.5); i++) {
                configs.push({ 
                    type: 'basic', 
                    delay: 600,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.8); i++) {
                configs.push({ 
                    type: 'fast', 
                    delay: 400,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.5); i++) {
                configs.push({ 
                    type: 'dash', 
                    delay: 700,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.4); i++) {
                configs.push({ 
                    type: 'split', 
                    delay: 1000,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.3); i++) {
                configs.push({ 
                    type: 'tank', 
                    delay: 1000,
                    modifiers: { healthMult, speedMult }
                });
            }
            configs.push({ 
                type: 'boss', 
                delay: 2500,
                modifiers: { healthMult: healthMult * 1.3, speedMult }
            });
        } else if (wave <= 10) {
            for (let i = 0; i < Math.floor(baseCount * 0.4); i++) {
                configs.push({ 
                    type: 'basic', 
                    delay: 500,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.7); i++) {
                configs.push({ 
                    type: 'fast', 
                    delay: 350,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.5); i++) {
                configs.push({ 
                    type: 'dash', 
                    delay: 600,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.5); i++) {
                configs.push({ 
                    type: 'split', 
                    delay: 900,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.6); i++) {
                configs.push({ 
                    type: 'shield', 
                    delay: 800,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.4); i++) {
                configs.push({ 
                    type: 'tank', 
                    delay: 900,
                    modifiers: { healthMult, speedMult }
                });
            }
            if (wave % 5 === 0) {
                configs.push({ 
                    type: 'boss', 
                    delay: 3000,
                    modifiers: { healthMult: healthMult * 1.5, speedMult }
                });
            }
        } else {
            for (let i = 0; i < Math.floor(baseCount * 0.3); i++) {
                configs.push({ 
                    type: 'basic', 
                    delay: 400,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.6); i++) {
                configs.push({ 
                    type: 'fast', 
                    delay: 300,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.5); i++) {
                configs.push({ 
                    type: 'dash', 
                    delay: 500,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.6); i++) {
                configs.push({ 
                    type: 'split', 
                    delay: 800,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.6); i++) {
                configs.push({ 
                    type: 'shield', 
                    delay: 700,
                    modifiers: { healthMult, speedMult }
                });
            }
            for (let i = 0; i < Math.floor(wave * 0.5); i++) {
                configs.push({ 
                    type: 'tank', 
                    delay: 800,
                    modifiers: { healthMult, speedMult }
                });
            }
            if (wave % 5 === 0) {
                configs.push({ 
                    type: 'boss', 
                    delay: 3000,
                    modifiers: { healthMult: healthMult * 1.8, speedMult }
                });
            }
        }
        
        return configs;
    }
    
    spawnEnemy(type, modifiers = {}) {
        const enemyType = this.enemyTypes[type];
        const healthMult = modifiers.healthMult || 1;
        const speedMult = modifiers.speedMult || 1;
        
        const enemy = {
            type: type,
            health: enemyType.health * healthMult,
            maxHealth: enemyType.health * healthMult,
            baseSpeed: enemyType.speed * speedMult,
            speed: enemyType.speed * speedMult,
            reward: enemyType.reward,
            pathIndex: 0,
            progress: 0,
            x: this.spawnPoint.x,
            y: this.spawnPoint.y,
            special: enemyType.special
        };
        
        if (enemyType.special === ENEMY_SPECIALS.SHIELD) {
            enemy.shieldHealth = (enemyType.shieldHealth || 30) * healthMult;
            enemy.maxShieldHealth = enemy.shieldHealth;
        }
        
        if (enemyType.special === ENEMY_SPECIALS.DASH) {
            enemy.dashTimer = 0;
            enemy.isDashing = false;
            enemy.dashCooldown = enemyType.dashInterval || 2500;
            enemy.dashDuration = enemyType.dashDuration || 800;
            enemy.dashMultiplier = enemyType.dashMultiplier || 3;
        }
        
        if (enemyType.special === ENEMY_SPECIALS.SPLIT) {
            enemy.splitCount = enemyType.splitCount || 2;
        }
        
        if (enemyType.special === ENEMY_SPECIALS.BOSS) {
            enemy.interferenceTimer = 0;
            enemy.interferenceRadius = enemyType.interferenceRadius || 3;
            enemy.interferenceInterval = enemyType.interferenceInterval || 3000;
            enemy.interferenceDuration = enemyType.interferenceDuration || 2000;
            enemy.isInterfering = false;
        }
        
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
        
        if (enemy.special === ENEMY_SPECIALS.SHIELD) {
            const shieldBar = document.createElement('div');
            shieldBar.className = 'shield-bar';
            shieldBar.style.cssText = `
                position: absolute;
                top: -14px;
                left: 50%;
                transform: translateX(-50%);
                width: 30px;
                height: 4px;
                background: rgba(0, 0, 0, 0.5);
                border-radius: 2px;
                overflow: hidden;
            `;
            
            const shieldFill = document.createElement('div');
            shieldFill.className = 'shield-fill';
            shieldFill.style.cssText = `
                height: 100%;
                width: 100%;
                background: #00ccff;
                transition: width 0.2s ease;
            `;
            
            shieldBar.appendChild(shieldFill);
            enemyDiv.appendChild(shieldBar);
            enemy.shieldFill = shieldFill;
        }
        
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
        
        this.updateUpgrading(deltaTime);
        this.updateEnergyGeneration(deltaTime);
        this.updateEnemies(deltaTime);
        this.updateTurrets(deltaTime);
        this.updateProjectiles(deltaTime);
        this.checkWaveComplete();
        this.checkGameOver();
    }
    
    updateUpgrading(deltaTime) {
        const completed = [];
        
        this.upgradingBuildings.forEach((progress, key) => {
            const newProgress = progress + (deltaTime / 20);
            
            if (newProgress >= 100) {
                completed.push(key);
            } else {
                this.upgradingBuildings.set(key, newProgress);
            }
        });
        
        for (const key of completed) {
            this.upgradingBuildings.delete(key);
            
            const building = this.buildings.get(key);
            if (building) {
                building.level++;
                building.state = BUILDING_STATES.IDLE;
                
                const cell = document.querySelector(`.grid-cell[data-x="${building.x}"][data-y="${building.y}"]`);
                cell?.classList.remove('upgrading');
                
                if (this.selectedCell && 
                    this.selectedCell.x === building.x && 
                    this.selectedCell.y === building.y) {
                    this.showDetailPanel(building);
                }
            }
        }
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
            if (this.poweredBuildings.has(key)) {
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
        const newEnemies = [];
        
        const previousInterference = new Map(this.bossInterference);
        this.bossInterference.clear();
        
        for (let i = 0; i < this.enemies.length; i++) {
            const enemy = this.enemies[i];
            
            if (enemy.special === ENEMY_SPECIALS.DASH) {
                enemy.dashTimer += deltaTime;
                
                enemy.speed = enemy.isDashing ? 
                    enemy.baseSpeed * enemy.dashMultiplier : enemy.baseSpeed;
                
                if (!enemy.isDashing && enemy.dashTimer >= enemy.dashCooldown) {
                    enemy.isDashing = true;
                    enemy.dashTimer = 0;
                    enemy.element?.classList.add('dashing');
                } else if (enemy.isDashing && enemy.dashTimer >= enemy.dashDuration) {
                    enemy.isDashing = false;
                    enemy.dashTimer = 0;
                    enemy.element?.classList.remove('dashing');
                }
            }
            
            if (enemy.special === ENEMY_SPECIALS.BOSS) {
                enemy.interferenceTimer += deltaTime;
                
                if (!enemy.isInterfering) {
                    const neighbors = [
                        { x: Math.floor(enemy.x), y: Math.floor(enemy.y) },
                        { x: Math.floor(enemy.x) + 1, y: Math.floor(enemy.y) },
                        { x: Math.floor(enemy.x) - 1, y: Math.floor(enemy.y) },
                        { x: Math.floor(enemy.x), y: Math.floor(enemy.y) + 1 },
                        { x: Math.floor(enemy.x), y: Math.floor(enemy.y) - 1 },
                        { x: Math.floor(enemy.x) + 1, y: Math.floor(enemy.y) + 1 },
                        { x: Math.floor(enemy.x) - 1, y: Math.floor(enemy.y) - 1 },
                        { x: Math.floor(enemy.x) + 1, y: Math.floor(enemy.y) - 1 },
                        { x: Math.floor(enemy.x) - 1, y: Math.floor(enemy.y) + 1 }
                    ];
                    
                    for (const pos of neighbors) {
                        const key = `${pos.x},${pos.y}`;
                        const dx = pos.x - enemy.x;
                        const dy = pos.y - enemy.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        
                        if (dist <= enemy.interferenceRadius) {
                            this.bossInterference.set(key, true);
                        }
                    }
                }
                
                if (!enemy.isInterfering && enemy.interferenceTimer >= enemy.interferenceInterval) {
                    enemy.isInterfering = true;
                    enemy.interferenceTimer = 0;
                    enemy.element?.classList.add('interfering');
                } else if (enemy.isInterfering && enemy.interferenceTimer >= enemy.interferenceDuration) {
                    enemy.isInterfering = false;
                    enemy.interferenceTimer = 0;
                    enemy.element?.classList.remove('interfering');
                }
            }
            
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
        
        let interferenceChanged = false;
        if (this.bossInterference.size !== previousInterference.size) {
            interferenceChanged = true;
        } else {
            for (const key of this.bossInterference.keys()) {
                if (!previousInterference.has(key)) {
                    interferenceChanged = true;
                    break;
                }
            }
        }
        
        if (interferenceChanged) {
            this.updatePowerNetwork();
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
                const isPowered = this.poweredBuildings.has(key);
                const isUpgrading = this.upgradingBuildings.has(key);
                
                if (!isPowered || isUpgrading) {
                    building.state = !isPowered ? BUILDING_STATES.UNPOWERED : BUILDING_STATES.UPGRADING;
                    return;
                }
                
                let heat = this.heatMaps.get(key) || 0;
                
                if (building.state === BUILDING_STATES.OVERHEATED) {
                    heat -= type.coolRate * (deltaTime / 1000);
                    if (heat <= 0) {
                        heat = 0;
                        building.state = BUILDING_STATES.IDLE;
                    }
                    this.heatMaps.set(key, heat);
                    return;
                }
                
                if (!this.attackTimers.has(key)) {
                    this.attackTimers.set(key, 0);
                }
                
                let timer = this.attackTimers.get(key);
                timer += deltaTime;
                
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
                
                if (target && timer >= type.fireRate && heat < type.maxHeat) {
                    timer = 0;
                    heat += type.heatPerSecond;
                    building.state = BUILDING_STATES.ATTACKING;
                    
                    if (heat >= type.maxHeat) {
                        heat = type.maxHeat;
                        building.state = BUILDING_STATES.OVERHEATED;
                    }
                    
                    this.fireProjectile(building, target, damage, type);
                } else if (!target) {
                    if (building.state === BUILDING_STATES.ATTACKING) {
                        building.state = BUILDING_STATES.IDLE;
                    }
                    
                    if (heat > 0) heat -= type.coolRate * 0.5 * (deltaTime / 1000);
                }
                
                this.attackTimers.set(key, timer);
                this.heatMaps.set(key, Math.max(0, heat));
                
                if (this.selectedCell && 
                    this.selectedCell.x === building.x && 
                    this.selectedCell.y === building.y) {
                    this.showDetailPanel(building);
                }
            }
        });
        
        this.updateBuildingVisuals();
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
        if (enemy.special === ENEMY_SPECIALS.SHIELD && enemy.shieldHealth > 0) {
            const shieldDamage = Math.min(damage, enemy.shieldHealth);
            enemy.shieldHealth -= shieldDamage;
            damage -= shieldDamage;
            
            if (enemy.shieldFill) {
                const shieldPercent = (enemy.shieldHealth / enemy.maxShieldHealth) * 100;
                enemy.shieldFill.style.width = `${Math.max(0, shieldPercent)}%`;
            }
            
            if (damage <= 0) return;
        }
        
        enemy.health -= damage;
        
        if (enemy.healthFill) {
            const healthPercent = (enemy.health / enemy.maxHealth) * 100;
            enemy.healthFill.style.width = `${Math.max(0, healthPercent)}%`;
        }
        
        if (enemy.health <= 0) {
            this.gold += enemy.reward;
            
            if (enemy.special === ENEMY_SPECIALS.SPLIT) {
                for (let s = 0; s < enemy.splitCount; s++) {
                    const splitEnemy = {
                        type: 'fast',
                        health: 15,
                        maxHealth: 15,
                        baseSpeed: 1.8,
                        speed: 1.8,
                        reward: 8,
                        pathIndex: enemy.pathIndex,
                        progress: enemy.progress,
                        x: enemy.x + (Math.random() - 0.5) * 0.5,
                        y: enemy.y + (Math.random() - 0.5) * 0.5,
                        special: null
                    };
                    this.enemies.push(splitEnemy);
                    this.createEnemyElement(splitEnemy);
                }
            }
            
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
            
            const waveReward = 25 + this.wave * 15;
            this.gold += waveReward;
            
            this.bossInterference.clear();
            this.updatePowerNetwork();
            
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
    
    .grid-cell.powered {
        border-color: rgba(0, 255, 136, 0.6) !important;
        box-shadow: 0 0 15px rgba(0, 255, 136, 0.3) inset !important;
    }
    
    .grid-cell.unpowered {
        border-color: rgba(255, 51, 102, 0.4) !important;
        background: rgba(255, 51, 102, 0.1) !important;
    }
    
    .grid-cell.overheated {
        border-color: rgba(255, 102, 0, 0.8) !important;
        box-shadow: 0 0 20px rgba(255, 102, 0, 0.5) inset, 0 0 30px rgba(255, 102, 0, 0.3) !important;
        animation: overheat-pulse 0.5s infinite;
    }
    
    .grid-cell.interfered {
        border-color: rgba(153, 102, 255, 0.6) !important;
        background: rgba(153, 102, 255, 0.15) !important;
        animation: interference-pulse 0.8s infinite;
    }
    
    .grid-cell.upgrading {
        animation: upgrading-glow 1s infinite;
    }
    
    @keyframes overheat-pulse {
        0%, 100% { box-shadow: 0 0 20px rgba(255, 102, 0, 0.5) inset; }
        50% { box-shadow: 0 0 30px rgba(255, 102, 0, 0.8) inset, 0 0 40px rgba(255, 102, 0, 0.4); }
    }
    
    @keyframes interference-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.6; }
    }
    
    @keyframes upgrading-glow {
        0%, 100% { box-shadow: 0 0 10px rgba(255, 204, 0, 0.3); }
        50% { box-shadow: 0 0 25px rgba(255, 204, 0, 0.6); }
    }
    
    .enemy.dashing {
        box-shadow: 0 0 20px rgba(255, 102, 204, 0.8) !important;
        animation: dash-glow 0.1s infinite;
    }
    
    .enemy.interfering {
        box-shadow: 0 0 30px rgba(153, 102, 255, 0.8), 0 0 60px rgba(153, 102, 255, 0.4) !important;
        animation: boss-interfere 0.5s infinite;
    }
    
    @keyframes dash-glow {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.1); }
    }
    
    @keyframes boss-interfere {
        0%, 100% { box-shadow: 0 0 30px rgba(153, 102, 255, 0.8); }
        50% { box-shadow: 0 0 50px rgba(153, 102, 255, 1), 0 0 80px rgba(153, 102, 255, 0.5); }
    }
`;
document.head.appendChild(style);

const game = new EnergyFactoryDefense();
