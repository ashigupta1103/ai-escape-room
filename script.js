// Game State
const state = {
    currentLevel: 0,
    progress: 0,
    l1Items: [
        "Reach destination",
        "Start engine",
        "Enter car",
        "Drive"
    ],
    l1Correct: ["Enter car", "Start engine", "Drive", "Reach destination"],
    l2Grid: [],
    l2AgentPos: { x: 0, y: 0 },
    l2GoalPos: { x: 4, y: 4 },
    l2Obstacles: [
        { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 3, y: 0 }, { x: 4, y: 2 }
    ],
    l2Moves: 0,
    l2Limit: Infinity,
    l2Phase: 1, // 1: Free movement, 2: 6-move constraint
    l3Phase: 1, // 1: Priority choice, 2: Cost constraint change
    l3Priority: null
};

// DOM Elements
const screens = document.querySelectorAll('.screen');
const progressFill = document.getElementById('progress-fill');

// Navigation
function showScreen(id) {
    screens.forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    
    // Update progress
    const levels = ['screen-start', 'screen-level1', 'screen-level2', 'screen-level3', 'screen-end'];
    const idx = levels.indexOf(id);
    state.progress = (idx / (levels.length - 1)) * 100;
    progressFill.style.width = `${state.progress}%`;
}

// Initializers
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-start').addEventListener('click', () => {
        initLevel1();
        showScreen('screen-level1');
    });

    document.getElementById('btn-check-l1').addEventListener('click', checkLevel1);
    document.getElementById('btn-retry-l2').addEventListener('click', initLevel2);
    document.getElementById('btn-next-l2').addEventListener('click', () => showScreen('screen-level3'));
    document.getElementById('btn-finish').addEventListener('click', () => showScreen('screen-end'));
    document.getElementById('btn-restart').addEventListener('click', () => location.reload());

    // Keyboard Support for Level 2
    window.addEventListener('keydown', (e) => {
        if (document.getElementById('screen-level2').classList.contains('active')) {
            if (e.key === 'ArrowUp') moveAgent('up');
            if (e.key === 'ArrowDown') moveAgent('down');
            if (e.key === 'ArrowLeft') moveAgent('left');
            if (e.key === 'ArrowRight') moveAgent('right');
        }
    });
});

// LEVEL 1: ARRANGE THE PLAN
function initLevel1() {
    const list = document.getElementById('sortable-list');
    list.innerHTML = '';
    
    // Shuffle
    const shuffled = [...state.l1Items].sort(() => Math.random() - 0.5);
    
    shuffled.forEach((text, i) => {
        const item = document.createElement('div');
        item.className = 'sortable-item';
        item.draggable = true;
        item.innerHTML = `
            <span class="number">${i + 1}</span> 
            <span style="flex: 1">${text}</span>
            <div class="sort-controls">
                <button class="sort-btn" onclick="event.stopPropagation(); moveItem(${i}, 'up')">↑</button>
                <button class="sort-btn" onclick="event.stopPropagation(); moveItem(${i}, 'down')">↓</button>
            </div>
        `;
        item.dataset.text = text;
        list.appendChild(item);
    });
}

window.moveItem = function(index, direction) {
    const list = document.getElementById('sortable-list');
    const items = Array.from(list.children);
    const item = items[index];
    
    if (direction === 'up' && index > 0) {
        list.insertBefore(item, items[index - 1]);
    } else if (direction === 'down' && index < items.length - 1) {
        list.insertBefore(items[index + 1], item);
    }
    
    // Update all onclick handlers to reflect new indices
    Array.from(list.children).forEach((el, i) => {
        const btns = el.querySelectorAll('.sort-btn');
        btns[0].setAttribute('onclick', `event.stopPropagation(); moveItem(${i}, 'up')`);
        btns[1].setAttribute('onclick', `event.stopPropagation(); moveItem(${i}, 'down')`);
    });
    
    updateNumbers();
};

function updateNumbers() {
    const items = document.querySelectorAll('.sortable-item .number');
    items.forEach((span, i) => span.innerText = i + 1);
}

function checkLevel1() {
    const currentOrder = Array.from(document.querySelectorAll('.sortable-item')).map(el => el.dataset.text);
    const feedback = document.getElementById('feedback-l1');
    
    if (JSON.stringify(currentOrder) === JSON.stringify(state.l1Correct)) {
        feedback.innerText = "Correct! Sequence validated.";
        feedback.className = "feedback success";
        setTimeout(() => {
            initLevel2();
            showScreen('screen-level2');
        }, 1500);
    } else {
        feedback.innerText = "Error: Sequence illogical. Hint: You must be inside before you can start the engine.";
        feedback.className = "feedback error";
    }
}

// LEVEL 2: PATH PLANNING GRID
function initLevel2() {
    const gridEl = document.getElementById('grid');
    gridEl.innerHTML = '';
    state.l2AgentPos = { x: 0, y: 0 };
    state.l2Moves = 0;
    updateMoveCounter();
    
    for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 5; x++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.id = `cell-${x}-${y}`;
            
            if (x === state.l2AgentPos.x && y === state.l2AgentPos.y) cell.classList.add('start', 'agent');
            else if (x === state.l2GoalPos.x && y === state.l2GoalPos.y) {
                cell.classList.add('goal');
                cell.innerText = 'G';
            }
            else if (state.l2Obstacles.some(o => o.x === x && o.y === y)) cell.classList.add('obstacle');
            
            if (x === 0 && y === 0) cell.innerText = 'S';
            
            gridEl.appendChild(cell);
        }
    }
    
    document.getElementById('btn-next-l2').classList.add('hidden');
    document.getElementById('btn-retry-l2').classList.add('hidden');
    document.getElementById('feedback-l2').innerText = '';
}

function updateMoveCounter() {
    document.getElementById('move-val').innerText = state.l2Moves;
    document.getElementById('move-limit').innerText = state.l2Limit === Infinity ? '∞' : state.l2Limit;
}

window.moveAgent = function(direction) {
    const nextPos = { ...state.l2AgentPos };
    
    if (direction === 'up' && nextPos.y > 0) nextPos.y--;
    else if (direction === 'down' && nextPos.y < 4) nextPos.y++;
    else if (direction === 'left' && nextPos.x > 0) nextPos.x--;
    else if (direction === 'right' && nextPos.x < 4) nextPos.x++;
    else return; // No move
    
    // Check obstacle
    if (state.l2Obstacles.some(o => o.x === nextPos.x && o.y === nextPos.y)) {
        showL2Feedback("Collision detected! Recalculating...", "error");
        return;
    }
    
    // Move valid
    const oldCell = document.getElementById(`cell-${state.l2AgentPos.x}-${state.l2AgentPos.y}`);
    oldCell.classList.remove('agent');
    
    state.l2AgentPos = nextPos;
    state.l2Moves++;
    updateMoveCounter();
    
    const newCell = document.getElementById(`cell-${state.l2AgentPos.x}-${state.l2AgentPos.y}`);
    newCell.classList.add('agent');
    
    // Check limit
    if (state.l2Limit !== Infinity && state.l2Moves > state.l2Limit) {
        showL2Feedback("Move limit exceeded! Try a more optimal path.", "error");
        document.getElementById('btn-retry-l2').classList.remove('hidden');
        return;
    }
    
    // Check goal
    if (state.l2AgentPos.x === state.l2GoalPos.x && state.l2AgentPos.y === state.l2GoalPos.y) {
        if (state.l2Phase === 1) {
            showL2PhaseTwist();
        } else {
            showL2Feedback("Optimal path found! Level Complete.", "success");
            document.getElementById('btn-next-l2').classList.remove('hidden');
        }
    }
};

function showL2Feedback(msg, type) {
    const f = document.getElementById('feedback-l2');
    f.innerText = msg;
    f.className = `feedback ${type}`;
}

function showL2PhaseTwist() {
    state.l2Phase = 2;
    state.l2GoalPos = { x: 3, y: 3 }; 
    state.l2Limit = 6;
    
    showL2Feedback("Constraint added: You only have 6 moves to reach the Goal (now relocated to 3,3).", "success");
    document.getElementById('l2-title').innerText = "Level 2: Constraint Optimization";
    
    setTimeout(() => {
        initLevel2();
    }, 2000);
}


// LEVEL 3: OPTIMAL PLAN
window.selectPriority = function(priority) {
    state.l3Priority = priority;
    const feedback = document.getElementById('feedback-l3');
    
    if (state.l3Phase === 1) {
        if (priority === 'time') {
            feedback.innerText = "Correct. Plan A is fastest (5 steps).";
            feedback.className = "feedback success";
            document.querySelectorAll('.plan-card').forEach(c => c.classList.remove('selected'));
            document.querySelector('[data-plan="A"]').classList.add('selected');
            
            setTimeout(() => {
                showL3PhaseTwist();
            }, 1500);
        } else {
            feedback.innerText = "Sub-optimal: Plan B is cheaper but too slow for current priority.";
            feedback.className = "feedback error";
        }
    } else {
        // Phase 2: Cost matters more
        if (priority === 'cost') {
            feedback.innerText = "Correct! Plan B is most cost-effective (20 Credits).";
            feedback.className = "feedback success";
            document.querySelectorAll('.plan-card').forEach(c => c.classList.remove('selected'));
            document.querySelector('[data-plan="B"]').classList.add('selected');
            document.getElementById('btn-finish').classList.remove('hidden');
        } else {
            feedback.innerText = "Error: High cost plan selected under budget constraints.";
            feedback.className = "feedback error";
        }
    }
};

function showL3PhaseTwist() {
    state.l3Phase = 2;
    document.getElementById('l3-desc').innerText = "Constraint Change: Now cost matters more than time.";
    document.getElementById('l3-question').innerText = "Which plan is best now?";
    document.getElementById('feedback-l3').innerText = "";
}

