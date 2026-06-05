// ============================================================================
// ĐỒ ÁN: TÌM ĐƯỜNG VỀ NHÀ - THUẬT TOÁN LEO ĐỒI (HILL CLIMBING)
// ============================================================================

// --- BIẾN TOÀN CỤC ---
let globalNodes = [];
let globalEdges = [];
let currentMapContext = 1;

// ============================================================================
// [BỘ NÃO MA TRẬN] 
// ============================================================================
const MAP1_WEIGHTS = {
    "1-2": 4, "2-3": 5, "3-4": 7, "4-5": 8,     
    "6-7": 2, "7-8": 5, "8-9": 9, "9-10": 6,    
    "11-12": 7, "12-13": 8, "13-14": 3, "14-15": 6, 
    "16-17": 9, "17-18": 10, "18-19": 6, "19-20": 4, 
    "1-6": 6, "6-11": 3, "11-16": 5,            
    "2-7": 3, "7-12": 6, "12-17": 8,            
    "3-8": 9, "8-13": 4, "13-18": 7,            
    "4-9": 10, "9-14": 8, "14-19": 5,           
    "5-10": 2, "10-15": 7, "15-20": 9           
};

// ============================================================================
// [NGƯỜI SỐ 4: KỸ SƯ DATA] Lưới tọa độ & Trọng Số
// ============================================================================
function loadMapData(mapType) {
    currentMapContext = mapType;
    let tempNodes = [];
    let tempEdges = [];
    let cols = 5;
    let rows = 4;

    // 1. TẠO 20 ĐỈNH TỌA ĐỘ 
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            let currentId = r * cols + c + 1;
            tempNodes.push({
                id: currentId,
                x: 100 + c * 150,
                y: 100 + r * 130,
                label: currentId === 1 ? "Start" : (currentId === 20 ? "Goal" : "N" + currentId),
                start: currentId === 1,
                goal: currentId === 20
            });
        }
    }

    if (mapType === 1) {
        // ================================================================
        // MAP 1: VẼ ĐẦY ĐỦ LƯỚI (FULL GRID) THEO MA TRẬN SUDOKU
        // ================================================================
        function getWeight(source, target) {
            let min = Math.min(source, target);
            let max = Math.max(source, target);
            return MAP1_WEIGHTS[min + "-" + max] || 5; 
        }

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                let id = r * cols + c + 1;
                if (c < cols - 1) tempEdges.push({ source: id, target: id + 1, weight: getWeight(id, id + 1) });
                if (r < rows - 1) tempEdges.push({ source: id, target: id + cols, weight: getWeight(id, id + cols) });
            }
        }
    } else {
        // ================================================================
        // MAP 2:VẼ CÁC NHÁNH THEO KỊCH BẢN.
        // ================================================================
        let sparseEdges = [
            // --- ĐOẠN DẪN NHẬP (Chạy tới N11) ---
            { s: 1, t: 6, w: 2 }, 
            { s: 6, t: 11, w: 3 },

            // --- ĐƯỜNG ĐÚNG VỀ ĐÍCH (Từ N11 rẽ sang N12 -> N20) ---
            // TẠI N11 BỊ GÀI GIÁ 8 CỰC CHÁT, AI CHÊ KHÔNG ĐI ĐƯỜNG NÀY
            { s: 11, t: 12, w: 8 }, 
            { s: 12, t: 13, w: 4 }, 
            { s: 13, t: 14, w: 3 }, 
            { s: 14, t: 15, w: 2 }, 
            { s: 15, t: 20, w: 2 },

            // --- ĐƯỜNG BẪY XUỐNG ĐÁY ---
            // TẠI N11 THẤY ĐƯỜNG XUỐNG N16 GIÁ CÓ "1", AI MỜ MẮT ĐÂM ĐẦU VÀO
            { s: 11, t: 16, w: 3 }, 
            { s: 16, t: 17, w: 9 },
            { s: 17, t: 18, w: 6 },
            { s: 18, t: 19, w: 3 },
            // 🚫 BỊ CẮT ĐƯỜNG Ở ĐÂY: KHÔNG VẼ CẠNH NÀO TỪ 19 SANG 20!

            // --- THÊM NHÁNH PHỤ PHÍA TRÊN CHO BẢN ĐỒ ĐẸP MẮT MỘT XÍU ---
            { s: 1, t: 2, w: 9 }, 
            { s: 2, t: 3, w: 5 }, 
            { s: 3, t: 8, w: 6 }
        ];

        sparseEdges.forEach(e => {
            tempEdges.push({ source: e.s, target: e.t, weight: e.w });
        });
    }

    // CHUYỂN THÀNH ĐỒ THỊ VÔ HƯỚNG
    let finalEdges = [];
    tempEdges.forEach(e => {
        finalEdges.push({ source: e.source, target: e.target, weight: e.weight });
        finalEdges.push({ source: e.target, target: e.source, weight: e.weight });
    });

    return { nodes: tempNodes, edges: finalEdges };
}

// ============================================================================
// [NGƯỜI SỐ 2: LÕI THUẬT TOÁN]
// ============================================================================
function getHeuristic(nodeA, nodeB) {
    if (!nodeA || !nodeB) return Infinity;
    const dx = nodeA.x - nodeB.x;
    const dy = nodeA.y - nodeB.y;
    return Math.sqrt(dx * dx + dy * dy);
}

function runHillClimbing(startId, goalId, nodesArray, edgesArray) {
    let currentId = startId;
    let path = [currentId];
    const goalNode = nodesArray.find(n => n.id === goalId);

    if (!goalNode) return null;

    while (currentId !== goalId) {
        let connectedEdges = edgesArray.filter(e => e.source === currentId);
        let bestNeighborId = null;
        let minScore = Infinity;

        for (let edge of connectedEdges) {
            let neighborId = edge.target;
            
            // Cấm quay đầu vòng tròn
            if (path.includes(neighborId)) continue;

            let neighborNode = nodesArray.find(n => n.id === neighborId);
            let h = getHeuristic(neighborNode, goalNode);
            let score = h + (edge.weight * 30); 

            if (score < minScore) {
                minScore = score;
                bestNeighborId = neighborId;
            }
        }

        // BỊ KẸT KHI HẾT ĐƯỜNG TIẾN (Tại N19 bị cắt đường nên sẽ nhảy vào đây)
        if (bestNeighborId === null) {
            console.warn("Bị kẹt tại Cực đại địa phương: Đỉnh " + currentId);
            return path; 
        }

        currentId = bestNeighborId;
        path.push(currentId);
    }

    return path;
}

// ============================================================================
// [NGƯỜI SỐ 3: HỌA SĨ CANVAS] 
// ============================================================================
function renderState(ctx, nodesArray, edgesArray, pathArray, step, goalId) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // LAYER 1: VẼ ĐƯỜNG NỐI
    edgesArray.forEach(edge => {
        if (edge.source < edge.target) {
            const n1 = nodesArray.find(n => n.id === edge.source);
            const n2 = nodesArray.find(n => n.id === edge.target);

            if (n1 && n2) {
                ctx.beginPath();
                ctx.moveTo(n1.x, n1.y);
                ctx.lineTo(n2.x, n2.y);
                ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        }
    });

    // LAYER 2: VẼ TIA SÁNG CAM
    if (pathArray && pathArray.length > 0) {
        for (let i = 0; i < step; i++) {
            let n1 = nodesArray.find(n => n.id === pathArray[i]);
            let n2 = nodesArray.find(n => n.id === pathArray[i + 1]);
            if (n1 && n2) {
                ctx.beginPath();
                ctx.moveTo(n1.x, n1.y);
                ctx.lineTo(n2.x, n2.y);
                ctx.strokeStyle = "#ff5e00";
                ctx.lineWidth = 6;
                ctx.shadowBlur = 15;
                ctx.shadowColor = "#ff5e00";
                ctx.stroke();
                ctx.shadowBlur = 0;

                let dx = n2.x - n1.x;
                let dy = n2.y - n1.y;
                let angle = Math.atan2(dy, dx);
                let headlen = 16;
                let targetX = n2.x - 22 * Math.cos(angle);
                let targetY = n2.y - 22 * Math.sin(angle);

                ctx.beginPath();
                ctx.moveTo(targetX, targetY);
                ctx.lineTo(targetX - headlen * Math.cos(angle - Math.PI / 6), targetY - headlen * Math.sin(angle - Math.PI / 6));
                ctx.lineTo(targetX - headlen * Math.cos(angle + Math.PI / 6), targetY - headlen * Math.sin(angle + Math.PI / 6));
                ctx.lineTo(targetX, targetY);
                ctx.fillStyle = "#ff5e00";
                ctx.fill();
            }
        }
    }

    // LAYER 3: VẼ ĐỈNH
    nodesArray.forEach(node => {
        // Làm mờ đi các đỉnh thừa thãi ở Map 2 không có đường nối tới
        let hasEdges = edgesArray.some(e => e.source === node.id || e.target === node.id);
        if (!hasEdges && currentMapContext !== 1) {
            ctx.globalAlpha = 0.2; 
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, 20, 0, Math.PI * 2);

        let isPathNode = pathArray && pathArray.slice(0, step + 1).includes(node.id);

        if (isPathNode) ctx.fillStyle = "#ff5e00"; 
        else if (node.start) ctx.fillStyle = "#38ef7d"; 
        else if (node.goal) ctx.fillStyle = "#ff004c"; 
        else ctx.fillStyle = "#00c6ff"; 

        ctx.fill();
        ctx.shadowBlur = isPathNode ? 15 : 10;
        ctx.shadowColor = ctx.fillStyle;

        ctx.fillStyle = "#1e1e2f";
        ctx.font = "bold 14px Rajdhani, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowBlur = 0;
        ctx.fillText(node.label || node.id, node.x, node.y);
        ctx.globalAlpha = 1.0; 
    });

    // LAYER 4: VẼ TRỌNG SỐ
    edgesArray.forEach(edge => {
        if (edge.source < edge.target) {
            const n1 = nodesArray.find(n => n.id === edge.source);
            const n2 = nodesArray.find(n => n.id === edge.target);

            if (n1 && n2) {
                let midX = (n1.x + n2.x) / 2;
                let midY = (n1.y + n2.y) / 2;

                if (Math.abs(n1.x - n2.x) > Math.abs(n1.y - n2.y)) midY -= 12; 
                else midX += 15;

                ctx.beginPath();
                ctx.arc(midX, midY, 10, 0, Math.PI * 2);
                ctx.fillStyle = "#1e1e2f";
                ctx.fill();

                ctx.fillStyle = "#ff00ff";
                ctx.font = "bold 16px Rajdhani, sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(edge.weight, midX, midY);
            }
        }
    });

    // LAYER 5: CHỮ BÁO KẸT ĐỎ RỰC
    if (pathArray && pathArray.length > 0 && step >= pathArray.length - 1) {
        let finalId = pathArray[pathArray.length - 1];
        if (finalId !== goalId) {
            ctx.fillStyle = "#ff004c";
            ctx.font = "bold 40px Rajdhani, sans-serif";
            ctx.textAlign = "center";
            ctx.shadowBlur = 20;
            ctx.shadowColor = "#ff004c";
            ctx.fillText("BỊ KẸT TẠI ĐỈNH N" + finalId, ctx.canvas.width / 2, ctx.canvas.height / 2);
            ctx.shadowBlur = 0;
        }
    }
}

function drawGraph(ctx, nodesArray, edgesArray) {
    renderState(ctx, nodesArray, edgesArray, [], 0, 20);
}

function animatePath(ctx, nodesArray, edgesArray, pathArray, goalId) {
    if (!pathArray || pathArray.length === 0) return;

    let step = 0;
    renderState(ctx, nodesArray, edgesArray, pathArray, step, goalId);

    function animate() {
        if (step >= pathArray.length - 1) {
            renderState(ctx, nodesArray, edgesArray, pathArray, step, goalId);
            return;
        }
        step++;
        renderState(ctx, nodesArray, edgesArray, pathArray, step, goalId);
        setTimeout(animate, 600); 
    }
    setTimeout(animate, 600);
}

// ============================================================================
// [NGƯỜI SỐ 5: KỸ SƯ TƯƠNG TÁC] - CẬP NHẬT CHUỘT (1 CLICK & DOUBLE CLICK)
// ============================================================================
function setupMouseEvents(canvasObj, nodesArray) {
    // Reset các sự kiện cũ để tránh bị trùng lặp khi tải lại Map
    canvasObj.onclick = null;
    canvasObj.ondblclick = null;
    
    let clickTimer = null; // Bộ đếm thời gian để phân biệt 1 click và 2 click

    // 1. Bắt sự kiện Click đơn (Dành cho Điểm Xuất Phát)
    canvasObj.onclick = function (event) {
        if (clickTimer === null) {
            // Đặt đồng hồ chờ 250ms xem người dùng có click phát nữa không
            clickTimer = setTimeout(() => {
                clickTimer = null;
                processInteraction(event, 'start');
            }, 250); 
        }
    };

    // 2. Bắt sự kiện Click đúp (Dành cho Điểm Đích)
    canvasObj.ondblclick = function (event) {
        // Nếu phát hiện double click thì hủy ngay cái lệnh click 1 lần phía trên
        clearTimeout(clickTimer);
        clickTimer = null;
        processInteraction(event, 'goal');
    };

    // 3. Hàm xử lý logic chung (Toán học Pytago & Đồng bộ UI)
    function processInteraction(event, type) {
        const rect = canvasObj.getBoundingClientRect();
        const mouseX = event.clientX - rect.left;
        const mouseY = event.clientY - rect.top;

        // Thuật toán Pytago tìm đỉnh bị click trúng
        let clickedNode = nodesArray.find(node => {
            let dx = mouseX - node.x;
            let dy = mouseY - node.y;
            return Math.sqrt(dx * dx + dy * dy) <= 20;
        });

        if (clickedNode) {
            if (type === 'start') {
                // --- XỬ LÝ 1 CLICK (CHỌN START) ---
                if (!clickedNode.goal) { // Không cho phép chọn Start đè lên Goal
                    nodesArray.forEach(n => n.start = false);
                    clickedNode.start = true;
                    
                    let startSelect = document.getElementById('startNode');
                    if (startSelect) startSelect.value = clickedNode.id;
                    
                    if (typeof soundClick !== "undefined") soundClick.play();
                }
            } else if (type === 'goal') {
                // --- XỬ LÝ 2 CLICK (CHỌN GOAL) ---
                if (!clickedNode.start) { // Không cho phép chọn Goal đè lên Start
                    nodesArray.forEach(n => n.goal = false);
                    clickedNode.goal = true;
                    
                    let goalSelect = document.getElementById('goalNode');
                    if (goalSelect) goalSelect.value = clickedNode.id;
                    
                    if (typeof soundClick !== "undefined") soundClick.play();
                }
            }
            // Vẽ lại giao diện sau khi cập nhật trạng thái
            if (typeof drawGraph === "function") drawGraph(ctx, globalNodes, globalEdges);
        }
    }
}
// ============================================================================
// CHẠY MAIN LOOP
// ============================================================================
const canvas = document.getElementById('myCanvas');
const ctx = canvas.getContext('2d');
const btnLoadMap = document.getElementById('btnLoadMap');
const btnStart = document.getElementById('btnStart');
const btnReset = document.getElementById('btnReset');
const mapSelect = document.getElementById('mapSelect');
const statusText = document.getElementById('statusText');
const pathLog = document.getElementById('pathLog');

const soundClick = new Audio('https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3');
const soundStart = new Audio('https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3');

btnLoadMap.addEventListener('click', function () {
    soundClick.play();
    let mapType = parseInt(mapSelect.value);
    statusText.innerText = "Đang tải Map " + mapType + "...";
    statusText.style.color = "#00c6ff";
    pathLog.innerText = "...";
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let data = loadMapData(mapType);
    globalNodes = data.nodes || [];
    globalEdges = data.edges || [];

    drawGraph(ctx, globalNodes, globalEdges);
    setupMouseEvents(canvas, globalNodes);

    let startSelect = document.getElementById('startNode');
    let goalSelect = document.getElementById('goalNode');
    startSelect.innerHTML = "";
    goalSelect.innerHTML = "";

    globalNodes.forEach(node => {
        let opt1 = document.createElement("option");
        opt1.value = node.id;
        opt1.text = node.label + " (ID: " + node.id + ")";
        if (node.start) opt1.selected = true;
        startSelect.add(opt1);

        let opt2 = document.createElement("option");
        opt2.value = node.id;
        opt2.text = node.label + " (ID: " + node.id + ")";
        if (node.goal) opt2.selected = true;
        goalSelect.add(opt2);
    });
});

btnStart.addEventListener('click', function () {
    soundStart.play();
    statusText.innerText = "Đang chạy thuật toán Leo Đồi...";
    statusText.style.color = "#38ef7d";

    let startId = parseInt(document.getElementById('startNode').value);
    let goalId = parseInt(document.getElementById('goalNode').value);

    globalNodes.forEach(n => { n.start = false; n.goal = false; });
    globalNodes.find(n => n.id === startId).start = true;
    globalNodes.find(n => n.id === goalId).goal = true;

    // Chạy thuật toán
    let path = runHillClimbing(startId, goalId, globalNodes, globalEdges);

    // Chạy hiệu ứng vẽ
    animatePath(ctx, globalNodes, globalEdges, path, goalId);

    // In log đường đi ra UI
    if (path.length > 0 && path[path.length - 1] !== goalId) {
        pathLog.innerText = "LỖI: BỊ KẸT TẠI ĐỈNH N" + path[path.length - 1];
        pathLog.style.color = "red";
    } else {
        pathLog.innerText = path.join(" ➔ ");
        pathLog.style.color = "#2ecc71";
    }
});

btnReset.addEventListener('click', function () {
    soundClick.play();
    statusText.innerText = "Chưa bắt đầu";
    statusText.style.color = "#f1c40f";
    pathLog.innerText = "...";
    pathLog.style.color = "#2ecc71";
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    globalNodes = [];
    globalEdges = [];
    document.getElementById('startNode').innerHTML = "";
    document.getElementById('goalNode').innerHTML = "";
});