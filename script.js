let rowCount = 0; 
let testItems = []; 
let testIdCounter = 0; 

let studentData = [];

// --- 測驗項目管理核心函數 ---

// 1. 新增測驗項目
function addTestItem(initialName, initialScore) {
    const nameInput = document.getElementById('newTestName');
    const scoreInput = document.getElementById('newTestMaxScore');
    
    let name = initialName || nameInput.value.trim();
    let maxScore = initialScore || parseInt(scoreInput.value);

    if (name === "" || isNaN(maxScore) || maxScore <= 0) {
        if (!initialName) { 
            alert("請輸入有效的測驗名稱和滿分分數 (須大於 0)。");
        }
        return;
    }

    testIdCounter++;
    const newId = `t${testIdCounter}`;
    
    testItems.push({ id: newId, name: name, maxScore: maxScore });

    studentData.forEach(student => {
        student.scores[newId] = '';
    });
    
    if (!initialName) {
        nameInput.value = '';
        scoreInput.value = '30';
    }

    updateUI(); 
}

// 2. 刪除測驗項目
function deleteTestItem(testId) {
    if (!confirm(`確定要刪除此測驗項目嗎？所有相關成績將會遺失！`)) return;

    testItems = testItems.filter(item => item.id !== testId);

    studentData.forEach(student => {
        delete student.scores[testId];
    });

    updateUI(); 
}

// 3. 更新測驗項目名稱/滿分
function updateTestItemMeta(testId, type) {
    const item = testItems.find(i => i.id === testId);
    if (!item) return;

    if (type === 'name') {
        const newName = prompt("請輸入新的項目名稱:", item.name);
        if (newName && newName.trim() !== '') {
            item.name = newName.trim();
        }
    } else if (type === 'maxScore') {
        const newScore = prompt("請輸入新的滿分分數 (須為正整數):", item.maxScore);
        const newMaxScore = parseInt(newScore);
        if (!isNaN(newMaxScore) && newMaxScore > 0) {
            item.maxScore = newMaxScore;
        } else if (newScore !== null) {
            alert("滿分必須是有效的正整數。");
        }
    }
    updateUI();
}


// --- UI 更新與數據管理 ---

function renderTestButtons() {
    const listDiv = document.getElementById('test-list');
    listDiv.innerHTML = '';
    
    testItems.forEach(item => {
        const div = document.createElement('div');
        div.className = 'test-item';
        div.innerHTML = `
            <span class="test-item-name" onclick="updateTestItemMeta('${item.id}', 'name')">${item.name}</span>
            <span class="test-item-max" onclick="updateTestItemMeta('${item.id}', 'maxScore')">(滿分: ${item.maxScore})</span>
            <button class="delete-test-btn" onclick="deleteTestItem('${item.id}')">🗑</button>
        `;
        listDiv.appendChild(div);
    });
}

function renderTableHeader() {
    const headerRow = document.getElementById('table-header');
    
    let newHeaderHTML = `<th data-type="seat">座號</th><th data-type="name">姓名</th>`;

    testItems.forEach(item => {
        newHeaderHTML += `<th>${item.name} (${item.maxScore})</th>`;
    });

    newHeaderHTML += `<th data-type="total">總分</th><th data-type="rank">排名</th><th data-type="action" class="no-print">操作</th>`;
    
    headerRow.innerHTML = newHeaderHTML;
}

function renderTableBody() {
    const tableBody = document.getElementById('scoreTable').getElementsByTagName('tbody')[0];
    tableBody.innerHTML = '';
    
    studentData.forEach(student => {
        const newRow = tableBody.insertRow();
        newRow.id = student.id; 
        
        let rowHTML = `
            <td><input type="text" class="student-id" value="${student.seatId}" oninput="updateStudentMeta('${student.id}', 'seatId', this.value)"></td>
            <td><input type="text" class="student-name" value="${student.name}" oninput="updateStudentMeta('${student.id}', 'name', this.value)"></td>
        `;

        testItems.forEach(item => {
            const scoreValue = student.scores[item.id] !== undefined ? student.scores[item.id] : '';
            rowHTML += `
                <td><input type="number" step="0.1" value="${scoreValue}" class="score-input score-${item.id}" 
                oninput="updateStudentScore('${student.id}', '${item.id}', this.value)"></td>
            `;
        });

        rowHTML += `
            <td class="total-score">${student.totalScore}</td>
            <td class="rank">${student.rank}</td>
            <td class="no-print"><button onclick="removeRow('${student.id}')">🗑 移除</button></td>
        `;
        
        newRow.innerHTML = rowHTML;
    });

    calculateTotal(); 
}

function updateUI() {
    renderTestButtons();
    renderTableHeader();
    renderTableBody();
}


// --- 數據修改和計算邏輯 ---

function updateStudentMeta(studentId, field, value) {
    const student = studentData.find(s => s.id === studentId);
    if (student) {
        student[field] = value;
    }
}

function updateStudentScore(studentId, testId, value) {
    const student = studentData.find(s => s.id === studentId);
    const testItem = testItems.find(i => i.id === testId);

    if (student && testItem) {
        let score = parseFloat(value);
        if (isNaN(score) || score < 0) {
             student.scores[testId] = '';
        } else if (score > testItem.maxScore) {
            score = testItem.maxScore;
            const inputElement = document.querySelector(`#${studentId} .score-${testId}`);
            if (inputElement) inputElement.value = score; 
            student.scores[testId] = score;
        } else {
            student.scores[testId] = score;
        }

        calculateTotal(); 
    }
}

function calculateTotal() {
    studentData.forEach(student => {
        let total = 0;
        let hasValidScore = false;

        testItems.forEach(item => {
            const score = student.scores[item.id];
            
            if (typeof score === 'number' && !isNaN(score)) {
                total += score;
                hasValidScore = true;
            }
        });

        student.totalScore = hasValidScore ? Math.round(total * 10) / 10 : 0; 
    });

    rankStudents();

    studentData.forEach(student => {
        const row = document.getElementById(student.id);
        if (row) {
            row.querySelector('.total-score').textContent = student.totalScore;
            row.querySelector('.rank').textContent = student.rank;
        }
    });
}

function rankStudents() {
    const rankedStudents = studentData
        .filter(s => s.totalScore > 0)
        .sort((a, b) => b.totalScore - a.totalScore); 

    let currentRank = 0;
    let lastScore = -1;
    let studentsAtRank = 0;

    rankedStudents.forEach((student, index) => {
        if (student.totalScore !== lastScore) {
            currentRank += studentsAtRank;
            studentsAtRank = 1;
            lastScore = student.totalScore;
        } else {
            studentsAtRank++;
        }
        student.rank = currentRank + 1;
    });

    studentData.filter(s => s.totalScore === 0).forEach(s => s.rank = '');
}


// --- 學生名單管理 ---

function createNewStudent(seatId, name) {
    const newId = `s${Date.now() + Math.random().toString().slice(2, 6)}`; 
    const newScores = {};
    testItems.forEach(item => {
        newScores[item.id] = '';
    });

    studentData.push({
        id: newId,
        seatId: seatId,
        name: name,
        scores: newScores,
        totalScore: 0,
        rank: ''
    });
    
    return newId;
}

function addRow() {
    createNewStudent('', '');
    renderTableBody(); 
}

function removeRow(studentId) {
    if (!confirm("確定要移除這位學生嗎？")) return;
    studentData = studentData.filter(s => s.id !== studentId);
    updateUI();
}


// --- 匯入邏輯 (包含智慧判斷) ---

// 輔助函數：更穩健地解析 CSV 行，處理引號內的逗號
function csvToArray(text) {
    // 匹配引號包裹的內容或不包含逗號的內容
    const re_valid = /("([^"]|\\")*"|[^,]+)/g; 
    const array = [];
    let match;
    while(match = re_valid.exec(text)){
        let cell = match[0].trim();
        // 移除引號並替換轉義的引號
        if (cell.startsWith('"') && cell.endsWith('"')) {
            cell = cell.substring(1, cell.length - 1).replace(/\\"/g, '"');
        }
        array.push(cell);
    }
    return array;
}

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file || !file.name.toLowerCase().endsWith('.csv')) {
         alert("請上傳 CSV (.csv) 格式檔案。");
         return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        parseAndPopulate(e.target.result);
    };
    reader.readAsText(file, 'BIG5'); 
}

function parseAndPopulate(csvText) {
    // 1. 準備解析
    const cleanText = csvText.startsWith('\uFEFF') ? csvText.substring(1) : csvText;
    const lines = cleanText.split(/\r?\n/).map(line => line.trim()).filter(line => line !== '');
    
    if (lines.length === 0) {
        alert("檔案內容為空。");
        return;
    }

    // 2. 尋找標頭行
    let headerRowIndex = -1;
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('座號') && lines[i].includes('姓名')) {
            headerRowIndex = i;
            break;
        }
    }
    if (headerRowIndex === -1) {
        alert("找不到包含 '座號' 和 '姓名' 的標頭行。請檢查檔案格式。");
        return;
    }
    
    const headerRow = lines[headerRowIndex];
    const headerColumns = csvToArray(headerRow);
    
    const isFullScoreFile = headerColumns.includes('總分') && headerColumns.includes('排名');
    
    if (isFullScoreFile) {
        // --- 匯入完整的成績檔案 (繼續工作) ---
        if (studentData.length > 0) {
            if (!confirm("匯入完整的成績檔案將覆蓋現有所有測驗項目及學生資料，確定要繼續嗎？")) return;
        }
        
        // 重設全域變數
        testItems = [];
        testIdCounter = 0;
        studentData = [];
        
        // 3a. 解析測驗項目 (Test Items)
        for (let i = 2; i < headerColumns.length - 2; i++) {
            const header = headerColumns[i]; // e.g. "平時分數 (滿分40)"
            const match = header.match(/(.*)\s\(滿分(\d+)\)/);
            
            if (match) {
                const name = match[1].trim();
                const maxScore = parseInt(match[2]);
                
                testIdCounter++;
                const newId = `t${testIdCounter}`;
                testItems.push({ id: newId, name: name, maxScore: maxScore });
            } 
        }
        
        // 3b. 解析學生數據 (Student Data and Scores)
        const dataStartIndex = headerRowIndex + 1;
        const testItemCount = testItems.length;

        for (let i = dataStartIndex; i < lines.length; i++) {
            const line = lines[i];
            if (line === '') continue;
            
            const dataColumns = csvToArray(line);
            
            const seatId = dataColumns[0] || '';
            const name = dataColumns[1] || '';
            
            if (seatId !== '' && name !== '') {
                const newStudentId = createNewStudent(seatId, name);
                const newStudent = studentData.find(s => s.id === newStudentId);

                // 提取並儲存分數
                for (let j = 0; j < testItemCount; j++) {
                    const testItem = testItems[j];
                    const scoreIndexInLine = j + 2; // 分數從數據行的第三欄 (Index 2) 開始

                    let score = dataColumns[scoreIndexInLine];
                    score = parseFloat(score);

                    newStudent.scores[testItem.id] = isNaN(score) ? '' : score;
                }
            }
        }
        
        updateUI(); 
        alert(`成功匯入完整的成績檔案！(包含 ${testItems.length} 個測驗項目)`);
        
    } else {
        // --- 匯入學生名單檔案 (保留測驗項目設定) ---
        
        if (studentData.length > 0) {
            if (!confirm("匯入新名單將會覆蓋所有現有學生資料，但保留測驗項目設定，確定嗎？")) return;
        }
        studentData = []; 

        let studentCount = 0;
        const dataStartIndex = headerRowIndex + 1;

        for (let i = dataStartIndex; i < lines.length; i++) {
            const line = lines[i];
            const columns = line.split(',');
            
            const seatId = columns[0] ? columns[0].trim().replace(/"/g, '') : '';
            const name = columns[1] ? columns[1].trim().replace(/"/g, '') : '';
            
            if (seatId !== '' && name !== '') {
                createNewStudent(seatId, name); 
                studentCount++;
            }
        }
        
        if (studentCount > 0) {
            updateUI(); 
            alert(`成功匯入 ${studentCount} 位學生名單！`);
        } else {
            alert("匯入失敗或檔案中沒有可用的學生名單。請確認檔案格式為 CSV，且第一欄為座號，第二欄為姓名。");
        }
    }
}

// --- CSV/Excel 匯出功能 ---
function exportToCSV() {
    if (studentData.length === 0) {
        alert("目前沒有學生數據可供匯出。");
        return;
    }

    let csvContent = "座號,姓名,";
    
    testItems.forEach(item => {
        // 匯出格式包含滿分資訊，供下次匯入時識別為完整成績檔案
        csvContent += `"${item.name} (滿分${item.maxScore})",`; 
    });
    
    csvContent += "總分,排名\n"; 

    studentData.forEach(student => {
        let row = `${student.seatId},"${student.name}",`; 

        testItems.forEach(item => {
            const score = student.scores[item.id] !== undefined ? student.scores[item.id] : '';
            row += `${score},`;
        });

        row += `${student.totalScore},${student.rank}\n`;
        csvContent += row;
    });

    const BOM = "\uFEFF"; 
    const finalCSV = BOM + csvContent;

    const blob = new Blob([finalCSV], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    
    if (link.download !== undefined) { 
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        const date = new Date().toISOString().slice(0, 10).replace(/-/g, ''); 
        link.setAttribute("download", `體育成績登記表_${date}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } else {
        alert("您的瀏覽器可能不支持直接下載。");
    }
}


// --- 初始化和啟動 ---
document.addEventListener('DOMContentLoaded', () => {
    // 初始化時，加入幾個預設測驗項目
    addTestItem("平時分數", 40);
    addTestItem("期中考", 30);
    addTestItem("期末考", 30);
    
    document.getElementById('newTestName').value = '';
    document.getElementById('newTestMaxScore').value = '30';
    
    updateUI(); 
});