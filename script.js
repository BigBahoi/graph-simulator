const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const graphTypeSelect = document.getElementById('graphType');
const modeSelect = document.getElementById('mode');
const clearBtn = document.getElementById('clearBtn');
const exportBtn = document.getElementById('exportBtn');
const modeInfo = document.getElementById('modeInfo');
const nodeCountSpan = document.getElementById('nodeCount');
const edgeCountSpan = document.getElementById('edgeCount');

// Resize canvas
canvas.width = window.innerWidth - 350;
canvas.height = window.innerHeight - 100;

let nodes = [];
let edges = [];
let graphType = 'undirected';
let mode = 'add-node';
let selectedNode = null;
let firstSelectedNode = null;

const NODE_RADIUS = 20;
const modeMessages = {
    'add-node': 'Fă clic pe pânză pentru a adăuga noduri',
    'add-edge': 'Selectează două noduri pentru a adăuga o muchie',
    'select': 'Fă clic și trage pentru a mișca nodurile',
    'delete': 'Fă clic pe un nod sau muchie pentru a o șterge'
};

// Event listeners
graphTypeSelect.addEventListener('change', (e) => {
    graphType = e.target.value;
    draw();
});

modeSelect.addEventListener('change', (e) => {
    mode = e.target.value;
    modeInfo.textContent = modeMessages[mode];
    firstSelectedNode = null;
});

clearBtn.addEventListener('click', () => {
    if (confirm('Ești sigur că vrei să ștergi totul?')) {
        nodes = [];
        edges = [];
        draw();
        updateStats();
    }
});

exportBtn.addEventListener('click', () => {
    const graphData = { nodes, edges, type: graphType };
    const json = JSON.stringify(graphData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'graf.json';
    a.click();
});

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (mode === 'add-node') {
        addNode(x, y);
    } else if (mode === 'add-edge') {
        selectNodeForEdge(x, y);
    } else if (mode === 'delete') {
        deleteNodeOrEdge(x, y);
    }

    draw();
});

canvas.addEventListener('mousedown', (e) => {
    if (mode === 'select') {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        selectedNode = getNodeAtPoint(x, y);
    }
});

canvas.addEventListener('mousemove', (e) => {
    if (mode === 'select' && selectedNode) {
        const rect = canvas.getBoundingClientRect();
        selectedNode.x = e.clientX - rect.left;
        selectedNode.y = e.clientY - rect.top;
        draw();
    }
});

canvas.addEventListener('mouseup', () => {
    selectedNode = null;
});

function addNode(x, y) {
    const id = nodes.length;
    nodes.push({ id, x, y, label: id });
    updateStats();
}

function selectNodeForEdge(x, y) {
    const node = getNodeAtPoint(x, y);
    if (!node) return;

    if (!firstSelectedNode) {
        firstSelectedNode = node;
    } else if (node === firstSelectedNode) {
        firstSelectedNode = null;
    } else {
        addEdge(firstSelectedNode.id, node.id);
        firstSelectedNode = null;
        updateStats();
    }
}

function addEdge(from, to) {
    if (graphType === 'undirected') {
        if (!edges.some(e => (e.from === from && e.to === to) || (e.from === to && e.to === from))) {
            edges.push({ from, to, directed: false });
        }
    } else {
        if (!edges.some(e => e.from === from && e.to === to)) {
            edges.push({ from, to, directed: true });
        }
    }
}

function deleteNodeOrEdge(x, y) {
    const node = getNodeAtPoint(x, y);
    if (node) {
        deleteNode(node.id);
        updateStats();
        return;
    }

    const edge = getEdgeAtPoint(x, y);
    if (edge) {
        edges = edges.filter(e => e !== edge);
        updateStats();
    }
}

function deleteNode(id) {
    nodes = nodes.filter(n => n.id !== id);
    edges = edges.filter(e => e.from !== id && e.to !== id);
}

function getNodeAtPoint(x, y) {
    return nodes.find(node => {
        const dx = node.x - x;
        const dy = node.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= NODE_RADIUS;
    });
}

function getEdgeAtPoint(x, y) {
    return edges.find(edge => {
        const from = nodes.find(n => n.id === edge.from);
        const to = nodes.find(n => n.id === edge.to);
        const dist = pointToLineDistance(x, y, from.x, from.y, to.x, to.y);
        return dist < 10;
    });
}

function pointToLineDistance(px, py, x1, y1, x2, y2) {
    const num = Math.abs((y2 - y1) * px - (x2 - x1) * py + x2 * y1 - y2 * x1);
    const den = Math.sqrt((y2 - y1) ** 2 + (x2 - x1) ** 2);
    return num / den;
}

function draw() {
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw edges
    edges.forEach(edge => {
        const from = nodes.find(n => n.id === edge.from);
        const to = nodes.find(n => n.id === edge.to);
        if (from && to) {
            drawEdge(from, to, edge.directed);
        }
    });

    // Draw nodes
    nodes.forEach(node => {
        drawNode(node);
    });

    // Highlight first selected node for edge mode
    if (firstSelectedNode && mode === 'add-edge') {
        ctx.strokeStyle = '#ffaa00';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(firstSelectedNode.x, firstSelectedNode.y, NODE_RADIUS + 5, 0, Math.PI * 2);
        ctx.stroke();
    }
}

function drawNode(node) {
    ctx.fillStyle = '#4CAF50';
    ctx.beginPath();
    ctx.arc(node.x, node.y, NODE_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.label, node.x, node.y);
}

function drawEdge(from, to, directed) {
    ctx.strokeStyle = '#2196F3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    if (directed) {
        drawArrow(from.x, from.y, to.x, to.y);
    }
}

function drawArrow(fromX, fromY, toX, toY) {
    const headlen = 15;
    const angle = Math.atan2(toY - fromY, toX - fromX);

    ctx.fillStyle = '#2196F3';
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
}

function updateStats() {
    nodeCountSpan.textContent = nodes.length;
    edgeCountSpan.textContent = edges.length;
}

// Initial draw
modeInfo.textContent = modeMessages[mode];
draw();
updateStats();

window.addEventListener('resize', () => {
    canvas.width = window.innerWidth - 350;
    canvas.height = window.innerHeight - 100;
    draw();
});
