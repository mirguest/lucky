// 全局变量
let maxNumber = 100;
let prizes = [];
let usedNumbers = new Set();
let currentPrizeIndex = -1;
let currentDrawnNumbers = [];
let currentRounds = []; // 记录每一轮的抽取结果
let isDrawing = false;
let drawInterval = null;
let allResults = {};
let currentBackground = { type: 'default', value: '' };
let isSettingsCollapsed = false;
let panelOpacity = 0.95;

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    loadFromLocalStorage();
    updatePrizeList();
    updateResults();
    loadBackground();
    loadSettingsState();
    loadPanelOpacity();
});

// 折叠/展开设置面板
function toggleSettings() {
    const content = document.getElementById('settingsContent');
    const icon = document.getElementById('toggleIcon');
    
    isSettingsCollapsed = !isSettingsCollapsed;
    
    if (isSettingsCollapsed) {
        content.classList.add('collapsed');
        icon.classList.add('collapsed');
    } else {
        content.classList.remove('collapsed');
        icon.classList.remove('collapsed');
    }
    
    localStorage.setItem('lottery_settingsCollapsed', isSettingsCollapsed);
}

// 加载设置面板状态
function loadSettingsState() {
    const savedState = localStorage.getItem('lottery_settingsCollapsed');
    if (savedState === 'true') {
        isSettingsCollapsed = true;
        document.getElementById('settingsContent').classList.add('collapsed');
        document.getElementById('toggleIcon').classList.add('collapsed');
    }
}

// 保存到本地存储
function saveToLocalStorage() {
    localStorage.setItem('lottery_maxNumber', maxNumber);
    localStorage.setItem('lottery_prizes', JSON.stringify(prizes));
    localStorage.setItem('lottery_usedNumbers', JSON.stringify([...usedNumbers]));
    localStorage.setItem('lottery_allResults', JSON.stringify(allResults));
    localStorage.setItem('lottery_background', JSON.stringify(currentBackground));
    localStorage.setItem('lottery_panelOpacity', panelOpacity);
}

// 从本地存储加载
function loadFromLocalStorage() {
    const savedMax = localStorage.getItem('lottery_maxNumber');
    if (savedMax) {
        maxNumber = parseInt(savedMax);
        document.getElementById('maxNumber').value = maxNumber;
    }
    
    const savedPrizes = localStorage.getItem('lottery_prizes');
    if (savedPrizes) {
        prizes = JSON.parse(savedPrizes);
    }
    
    const savedUsed = localStorage.getItem('lottery_usedNumbers');
    if (savedUsed) {
        usedNumbers = new Set(JSON.parse(savedUsed));
    }
    
    const savedResults = localStorage.getItem('lottery_allResults');
    if (savedResults) {
        allResults = JSON.parse(savedResults);
    }
    
    const savedBackground = localStorage.getItem('lottery_background');
    if (savedBackground) {
        currentBackground = JSON.parse(savedBackground);
    } else {
        // 第一次加载，尝试加载 background.jpg
        checkDefaultBackgroundImage();
    }
}

// 检查默认背景图片
function checkDefaultBackgroundImage() {
    const img = new Image();
    img.onload = function() {
        // 图片存在，设置为背景
        currentBackground = { type: 'image', value: 'background.jpg' };
        const select = document.getElementById('backgroundType');
        select.value = 'image';
        applyBackground();
        saveToLocalStorage();
    };
    img.onerror = function() {
        // 图片不存在，使用默认背景
        currentBackground = { type: 'default', value: '' };
        applyBackground();
    };
    img.src = 'background.jpg';
}

// 背景管理功能
function loadBackground() {
    const select = document.getElementById('backgroundType');
    select.value = currentBackground.type;
    applyBackground();
}

function changeBackgroundType() {
    const select = document.getElementById('backgroundType');
    const imageInput = document.getElementById('backgroundImage');
    
    currentBackground.type = select.value;
    
    // 显示/隐藏相关控件
    if (select.value === 'image') {
        imageInput.style.display = 'inline-block';
    } else {
        imageInput.style.display = 'none';
    }
    
    applyBackground();
    saveToLocalStorage();
}

function applyImageBackground() {
    const fileInput = document.getElementById('backgroundImage');
    const file = fileInput.files[0];
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            currentBackground.value = e.target.result;
            applyBackground();
            saveToLocalStorage();
        };
        reader.readAsDataURL(file);
    }
}

function applyBackground() {
    const body = document.body;
    
    if (currentBackground.type === 'image' && currentBackground.value) {
        body.style.background = `url('${currentBackground.value}') center/cover fixed`;
    } else {
        // 默认背景
        body.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }
}

// 透明度管理功能
function loadPanelOpacity() {
    const savedOpacity = localStorage.getItem('lottery_panelOpacity');
    if (savedOpacity) {
        panelOpacity = parseFloat(savedOpacity);
    }
    const slider = document.getElementById('panelOpacity');
    const display = document.getElementById('opacityValue');
    slider.value = Math.round(panelOpacity * 100);
    display.textContent = Math.round(panelOpacity * 100) + '%';
    applyPanelOpacity();
}

function updatePanelOpacity() {
    const slider = document.getElementById('panelOpacity');
    const display = document.getElementById('opacityValue');
    const value = parseInt(slider.value);
    
    panelOpacity = value / 100;
    display.textContent = value + '%';
    applyPanelOpacity();
    localStorage.setItem('lottery_panelOpacity', panelOpacity);
}

function applyPanelOpacity() {
    const panels = document.querySelectorAll('.settings-panel, .lottery-panel, .results-panel');
    panels.forEach(panel => {
        panel.style.background = `rgba(255, 255, 255, ${panelOpacity})`;
    });
}

// 更新最大号码
function updateMaxNumber() {
    const input = document.getElementById('maxNumber');
    const value = parseInt(input.value);
    
    if (value < 1) {
        alert('最大号码必须大于0！');
        return;
    }
    
    if (usedNumbers.size > 0 && value < maxNumber) {
        if (!confirm('修改最大号码可能会影响已抽取的号码，确定要修改吗？')) {
            input.value = maxNumber;
            return;
        }
    }
    
    maxNumber = value;
    saveToLocalStorage();
    alert(`最大号码已设置为 ${maxNumber}`);
}

// 添加奖项
function addPrize() {
    const nameInput = document.getElementById('prizeName');
    const countInput = document.getElementById('prizeCount');
    const drawCountInput = document.getElementById('prizeDrawCount');
    
    const name = nameInput.value.trim();
    const count = parseInt(countInput.value);
    const drawCount = parseInt(drawCountInput.value);
    
    if (!name) {
        alert('请输入奖项名称！');
        return;
    }
    
    if (count < 1) {
        alert('总人数必须大于0！');
        return;
    }
    
    if (drawCount < 1) {
        alert('每次抽取人数必须大于0！');
        return;
    }
    
    if (drawCount > count) {
        alert('每次抽取人数不能大于总人数！');
        return;
    }
    
    prizes.push({
        name: name,
        count: count,
        drawCount: drawCount,
        winners: [],
        completed: false
    });
    
    nameInput.value = '';
    countInput.value = '1';
    drawCountInput.value = '1';
    
    updatePrizeList();
    saveToLocalStorage();
}

// 删除奖项
function deletePrize(index) {
    if (!confirm(`确定要删除"${prizes[index].name}"吗？`)) {
        return;
    }
    
    // 如果奖项已有中奖者，从已使用号码中移除
    const prize = prizes[index];
    if (prize.winners.length > 0) {
        prize.winners.forEach(num => usedNumbers.delete(num));
        delete allResults[prize.name];
    }
    
    prizes.splice(index, 1);
    
    if (currentPrizeIndex >= prizes.length) {
        currentPrizeIndex = -1;
    }
    
    updatePrizeList();
    updateResults();
    saveToLocalStorage();
}

// 更新奖项列表显示
function updatePrizeList() {
    const prizeList = document.getElementById('prizeList');
    
    if (prizes.length === 0) {
        prizeList.innerHTML = '<p style="color: #999; text-align: center;">暂无奖项</p>';
        return;
    }
    
    prizeList.innerHTML = prizes.map((prize, index) => {
        const isCompleted = prize.completed;
        const isCurrent = index === currentPrizeIndex;
        const className = isCompleted ? 'completed' : (isCurrent ? 'drawing' : '');
        const drawCount = prize.drawCount || 1;
        
        return `
            <div class="prize-item ${className}">
                <div class="prize-info">
                    <strong>${prize.name}</strong>
                    <span>总人数：${prize.count}</span>
                    <span>每次抽取：${drawCount}人</span>
                    <span>已抽取：${prize.winners.length}/${prize.count}</span>
                    ${isCompleted ? '<span style="color: #28a745;">✓ 已完成</span>' : ''}
                    ${isCurrent ? '<span style="color: #ffc107;">● 抽奖中</span>' : ''}
                </div>
                <div class="prize-actions">
                    ${!isCompleted && !isCurrent ? 
                        `<button onclick="startPrizeDrawing(${index})">开始抽取</button>` : ''}
                    <button class="btn-danger" onclick="deletePrize(${index})">删除</button>
                </div>
            </div>
        `;
    }).join('');
}

// 开始抽取指定奖项
function startPrizeDrawing(index) {
    if (prizes[index].completed) {
        alert('该奖项已完成抽奖！');
        return;
    }
    
    currentPrizeIndex = index;
    currentDrawnNumbers = [];
    currentRounds = [];
    updateCurrentPrizeInfo();
    updatePrizeList();
    updateCurrentWinners();
}

// 更新当前奖项信息
function updateCurrentPrizeInfo() {
    const infoDiv = document.getElementById('currentPrizeInfo');
    
    if (currentPrizeIndex === -1 || !prizes[currentPrizeIndex]) {
        infoDiv.innerHTML = '<p>请选择要抽取的奖项</p>';
        document.getElementById('startBtn').disabled = true;
        return;
    }
    
    const prize = prizes[currentPrizeIndex];
    const remaining = prize.count - prize.winners.length;
    const drawCount = prize.drawCount || 1;
    const thisRoundCount = Math.min(drawCount, remaining);
    
    infoDiv.innerHTML = `
        <p>当前抽取：<strong style="color: #667eea; font-size: 1.3em;">${prize.name}</strong></p>
        <p>剩余 <strong style="color: #dc3545;">${remaining}</strong> 人 | 本轮抽取 <strong style="color: #28a745;">${thisRoundCount}</strong> 人</p>
    `;
    
    document.getElementById('startBtn').disabled = false;
}

// 生成随机号码（不重复）
function generateRandomNumber() {
    if (usedNumbers.size >= maxNumber) {
        alert('所有号码已被抽取！');
        return null;
    }
    
    let number;
    do {
        number = Math.floor(Math.random() * maxNumber) + 1;
    } while (usedNumbers.has(number));
    
    return number;
}

// 开始抽奖动画
function startLottery() {
    if (currentPrizeIndex === -1) {
        alert('请先选择要抽取的奖项！');
        return;
    }
    
    const prize = prizes[currentPrizeIndex];
    if (prize.winners.length >= prize.count) {
        alert('该奖项已完成抽取！');
        return;
    }
    
    isDrawing = true;
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
    
    const display = document.getElementById('numberDisplay');
    display.classList.add('rolling');
    
    // 计算本轮要抽取的人数
    const remaining = prize.count - prize.winners.length;
    const drawCount = prize.drawCount || 1;
    const thisRoundCount = Math.min(drawCount, remaining);
    
    // 根据人数动态调整字体大小
    let fontSize = '1em';
    if (thisRoundCount > 10) {
        fontSize = '0.3em';
    } else if (thisRoundCount > 5) {
        fontSize = '0.35em';
    } else if (thisRoundCount > 1) {
        fontSize = '0.4em';
    }
    
    // 快速滚动号码 - 根据人数显示多个或单个滚动数字
    drawInterval = setInterval(() => {
        if (thisRoundCount === 1) {
            // 单个号码，大字显示
            const randomNum = Math.floor(Math.random() * maxNumber) + 1;
            display.innerHTML = `<div style="font-size: 1em;">${String(randomNum).padStart(3, '0')}</div>`;
        } else {
            // 多个号码，并排显示
            const numbers = [];
            for (let i = 0; i < thisRoundCount; i++) {
                numbers.push(Math.floor(Math.random() * maxNumber) + 1);
            }
            const numberHtml = numbers.map(num => 
                `<span style="font-size: ${fontSize}; margin: 2px 3px; display: inline-block;">${String(num).padStart(3, '0')}</span>`
            ).join('');
            display.innerHTML = numberHtml;
        }
    }, 50);
}

// 停止抽奖
function stopLottery() {
    if (!isDrawing) return;
    
    clearInterval(drawInterval);
    isDrawing = false;
    
    const display = document.getElementById('numberDisplay');
    display.classList.remove('rolling');
    
    const prize = prizes[currentPrizeIndex];
    const remaining = prize.count - prize.winners.length;
    const drawCount = prize.drawCount || 1;
    const thisRoundCount = Math.min(drawCount, remaining);
    
    // 批量生成中奖号码
    const winnerNumbers = [];
    for (let i = 0; i < thisRoundCount; i++) {
        const winnerNumber = generateRandomNumber();
        if (winnerNumber === null) {
            break;
        }
        winnerNumbers.push(winnerNumber);
        usedNumbers.add(winnerNumber);
        prize.winners.push(winnerNumber);
        currentDrawnNumbers.push(winnerNumber);
    }
    
    if (winnerNumbers.length === 0) {
        document.getElementById('startBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
        return;
    }
    
    // 记录本轮抽取结果
    currentRounds.push([...winnerNumbers]);
    
    // 根据人数动态调整字体大小
    let fontSize = '1em';
    if (winnerNumbers.length > 10) {
        fontSize = '0.3em';
    } else if (winnerNumbers.length > 5) {
        fontSize = '0.35em';
    } else if (winnerNumbers.length > 1) {
        fontSize = '0.4em';
    }
    
    // 显示所有中奖号码在抽奖框中
    if (winnerNumbers.length === 1) {
        display.innerHTML = `<div style="font-size: 1em;">${String(winnerNumbers[0]).padStart(3, '0')}</div>`;
    } else {
        const numberHtml = winnerNumbers.map(num => 
            `<span style="font-size: ${fontSize}; margin: 2px 3px; display: inline-block;">${String(num).padStart(3, '0')}</span>`
        ).join('');
        display.innerHTML = numberHtml;
    }
    
    // 更新显示
    updateCurrentWinners();
    updateCurrentPrizeInfo();
    updatePrizeList();
    
    // 检查是否完成
    if (prize.winners.length >= prize.count) {
        prize.completed = true;
        allResults[prize.name] = [...prize.winners];
        setTimeout(() => {
            alert(`${prize.name}抽奖完成！`);
            currentPrizeIndex = -1;
            currentDrawnNumbers = [];
            currentRounds = [];
            updateCurrentPrizeInfo();
            updatePrizeList();
            updateResults();
        }, 500);
    }
    
    document.getElementById('startBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;
    
    saveToLocalStorage();
}

// 更新当前中奖号码显示
function updateCurrentWinners() {
    const winnersDiv = document.getElementById('currentWinners');
    
    if (currentRounds.length === 0) {
        winnersDiv.innerHTML = '';
        return;
    }
    
    let html = '<h3>本轮已抽取：</h3>';
    
    // 倒序显示，最新抽取的在上方
    [...currentRounds].reverse().forEach((roundNumbers, reverseIndex) => {
        const index = currentRounds.length - 1 - reverseIndex;
        html += `
            <div style="margin-bottom: 15px;">
                <div style="color: #666; font-size: 0.9em; margin-bottom: 5px;">第 ${index + 1} 次（${roundNumbers.length}人）</div>
                <div class="winners-display">
                    ${roundNumbers.map(num => 
                        `<div class="winner-number">${String(num).padStart(3, '0')}</div>`
                    ).join('')}
                </div>
            </div>
        `;
    });
    
    winnersDiv.innerHTML = html;
}

// 更新结果显示
function updateResults() {
    const resultsList = document.getElementById('resultsList');
    
    if (Object.keys(allResults).length === 0) {
        resultsList.innerHTML = '<p style="color: #999; text-align: center;">暂无抽奖结果</p>';
        return;
    }
    
    resultsList.innerHTML = Object.entries(allResults).map(([prizeName, winners]) => `
        <div class="result-group">
            <h3>🏆 ${prizeName} (${winners.length}人)</h3>
            <div class="result-numbers">
                ${winners.sort((a, b) => a - b).map(num => 
                    `<div class="result-number">${String(num).padStart(3, '0')}</div>`
                ).join('')}
            </div>
        </div>
    `).join('');
}

// 导出结果
function exportResults() {
    if (Object.keys(allResults).length === 0) {
        alert('暂无结果可导出！');
        return;
    }
    
    let text = '====== 联欢会抽奖结果 ======\n';
    text += `导出时间：${new Date().toLocaleString('zh-CN')}\n`;
    text += `入场券范围：1-${maxNumber}\n\n`;
    
    Object.entries(allResults).forEach(([prizeName, winners]) => {
        text += `【${prizeName}】 共${winners.length}人\n`;
        text += `中奖号码：${winners.sort((a, b) => a - b).join(', ')}\n\n`;
    });
    
    // 创建下载
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `抽奖结果_${new Date().getTime()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    
    alert('结果已导出！');
}

// 重置所有数据
function resetLottery() {
    if (!confirm('确定要重置所有数据吗？这将清除所有奖项和抽奖记录！')) {
        return;
    }
    
    prizes = [];
    usedNumbers.clear();
    currentPrizeIndex = -1;
    currentDrawnNumbers = [];
    allResults = {};
    currentRounds = [];
    
    document.getElementById('numberDisplay').textContent = '000';
    document.getElementById('currentWinners').innerHTML = '';
    
    updatePrizeList();
    updateCurrentPrizeInfo();
    updateResults();
    saveToLocalStorage();
    
    alert('已重置所有数据！');
}
