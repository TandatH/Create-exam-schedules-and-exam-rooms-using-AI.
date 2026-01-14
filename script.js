// === CẤU HÌNH DỮ LIỆU ===
const gdpt2018 = {
    primary: [
        { name: "Tiếng Việt", defaultTime: 60, weight: 3 },
        { name: "Toán", defaultTime: 40, weight: 3 },
        { name: "Tiếng Anh", defaultTime: 40, weight: 2 },
        { name: "Khoa học / TN&XH", defaultTime: 35, weight: 2 },
        { name: "Lịch sử & Địa lý", defaultTime: 35, weight: 2 },
        { name: "Tin học & Công nghệ", defaultTime: 35, weight: 1 }
    ],
    secondary: [
        { name: "Ngữ Văn", defaultTime: 90, weight: 3 },
        { name: "Toán", defaultTime: 90, weight: 3 },
        { name: "Tiếng Anh", defaultTime: 60, weight: 2 },
        { name: "KHTN (Lý-Hóa-Sinh)", defaultTime: 60, weight: 3 },
        { name: "Lịch sử & Địa lý", defaultTime: 45, weight: 2 },
        { name: "GDCD", defaultTime: 45, weight: 1 },
        { name: "Tin học", defaultTime: 45, weight: 1 },
        { name: "Công nghệ", defaultTime: 45, weight: 1 }
    ]
};

// Các biến lưu trữ trạng thái toàn cục
let exportQueue = [];         // Danh sách các khối đã lưu để xuất Excel
let currentScheduleData = null; // Dữ liệu lịch thi tạm của khối đang thao tác
let currentRoomDetails = [];    // Dữ liệu phòng thi tạm của khối đang thao tác

// === 1. QUẢN LÝ MÔN THI ===
function loadDefaultSubjects() {
    const grade = document.getElementById("gradeSelect").value;
    const sessionSelect = document.getElementById("sessionSelect");
    const tbody = document.getElementById("subjectList");
    tbody.innerHTML = "";

    let subjects = [];
    if (grade >= 1 && grade <= 5) {
        subjects = JSON.parse(JSON.stringify(gdpt2018.primary));
        sessionSelect.value = "morning";
    } else {
        subjects = JSON.parse(JSON.stringify(gdpt2018.secondary));
        sessionSelect.value = "afternoon";
    }

    subjects.forEach(sub => addSubjectRowToTable(sub.name, sub.defaultTime, sub.weight));
}

function addSubjectRowToTable(name = "", time = 45, weight = 2) {
    const tbody = document.getElementById("subjectList");
    const tr = document.createElement("tr");
    tr.innerHTML = `
        <td><input type="text" value="${name}" class="sub-name" style="width:95%"></td>
        <td><input type="number" value="${time}" class="sub-time" style="width:70px"></td>
        <td>
            <select class="sub-weight">
                <option value="3" ${weight===3?'selected':''}>Cao (Môn chính)</option>
                <option value="2" ${weight===2?'selected':''}>Trung bình</option>
                <option value="1" ${weight===1?'selected':''}>Thấp</option>
            </select>
        </td>
        <td><button class="btn-delete" onclick="this.parentElement.parentElement.remove()"><i class="fa-solid fa-trash"></i></button></td>
    `;
    tbody.appendChild(tr);
}

function addNewSubjectRow() {
    addSubjectRowToTable("Môn mới", 45, 2);
}

// === 2. QUẢN LÝ PHÒNG THI (AI LOGIC) ===
function analyzeRooms() {
    const totalRooms = parseInt(document.getElementById("schoolTotalRooms").value) || 0;
    const numClasses = parseInt(document.getElementById("gradeClasses").value) || 0;
    const studentsPerClass = parseInt(document.getElementById("studentsPerClass").value) || 40;
    const maxPerRoom = parseInt(document.getElementById("maxStudentsPerRoom").value) || 24;
    
    const resultBox = document.getElementById("roomAnalysisResult");

    if (numClasses > 0 && maxPerRoom > 0) {
        const totalStudents = numClasses * studentsPerClass;
        
        // Thuật toán chia phòng: Chia đều tối đa cho các phòng
        currentRoomDetails = [];
        let remaining = totalStudents;
        let roomIndex = 1;

        while (remaining > 0) {
            let count = Math.min(remaining, maxPerRoom);
            currentRoomDetails.push({
                name: `Phòng ${roomIndex.toString().padStart(2, '0')}`,
                count: count
            });
            remaining -= count;
            roomIndex++;
        }

        const roomsNeeded = currentRoomDetails.length;
        const spareRooms = totalRooms - roomsNeeded;

        // Render kết quả phân tích
        let alertHTML = "";
        if (totalRooms > 0) {
            if (spareRooms >= 0) {
                alertHTML = `<div class="alert-box alert-success"><i class="fa-solid fa-check"></i> Đủ phòng thi (Dư ${spareRooms} phòng)</div>`;
            } else {
                alertHTML = `<div class="alert-box alert-warning"><i class="fa-solid fa-triangle-exclamation"></i> Thiếu ${Math.abs(spareRooms)} phòng!</div>`;
            }
        }

        resultBox.innerHTML = `
            <div class="analysis-grid">
                <div class="stat-item"><span class="stat-value">${totalStudents}</span><span class="stat-label">Tổng Học Sinh</span></div>
                <div class="stat-item"><span class="stat-value">${roomsNeeded}</span><span class="stat-label">Số Phòng Cần</span></div>
                <div class="stat-item"><span class="stat-value">${maxPerRoom}</span><span class="stat-label">Max/Phòng</span></div>
            </div>
            ${alertHTML}
            <div style="margin-top:10px; font-size:0.85rem; color:#555; text-align:center;">
                <em>Chi tiết: ${roomsNeeded} phòng (Các phòng đầu ${maxPerRoom} HS, phòng cuối ${currentRoomDetails[currentRoomDetails.length-1].count} HS).</em>
            </div>
        `;
    }
}

// === 3. TẠO LỊCH THI (SCHEDULING) ===
function generateSchedule() {
    const startDateVal = document.getElementById("startDate").value;
    if (!startDateVal) { alert("Vui lòng chọn ngày bắt đầu!"); return; }
    
    const session = document.getElementById("sessionSelect").value;
    const startTimeStr = session === "morning" ? "07:30" : "13:30";

    // Lấy dữ liệu môn
    const rows = document.querySelectorAll("#subjectList tr");
    let subjects = [];
    rows.forEach(row => {
        subjects.push({
            name: row.querySelector(".sub-name").value,
            time: parseInt(row.querySelector(".sub-time").value),
            weight: parseInt(row.querySelector(".sub-weight").value)
        });
    });

    if (subjects.length === 0) { alert("Danh sách môn trống!"); return; }

    // SORT & BUCKETING (Xếp môn nặng lên trước, ghép cặp với môn nhẹ)
    subjects.sort((a, b) => b.weight - a.weight);
    
    let scheduleDays = [];
    let tempSubjects = [...subjects];
    const MAX_WEIGHT_PER_DAY = 5;

    while (tempSubjects.length > 0) {
        let dayBucket = [];
        let dayWeight = 0;
        
        let heavySub = tempSubjects.shift();
        dayBucket.push(heavySub);
        dayWeight += heavySub.weight;

        for (let i = 0; i < tempSubjects.length; i++) {
            if (dayWeight + tempSubjects[i].weight <= MAX_WEIGHT_PER_DAY) {
                dayBucket.push(tempSubjects[i]);
                tempSubjects.splice(i, 1);
                break; // Mỗi buổi chỉ thi tối đa 2 môn để đỡ áp lực
            }
        }
        scheduleDays.push(dayBucket);
    }

    // Lưu tạm thời
    currentScheduleData = {
        schedule: scheduleDays,
        startDate: startDateVal,
        startTime: startTimeStr,
        session: session
    };

    renderPreview(scheduleDays, startDateVal, startTimeStr);
    document.getElementById("resultSection").classList.remove("hidden");
    document.getElementById("resultSection").scrollIntoView({behavior: "smooth"});
}

function renderPreview(scheduleData, startDateStr, startTimeStr) {
    const container = document.getElementById("schedulePreview");
    container.innerHTML = "";
    
    let currentDate = new Date(startDateStr);
    let htmlContent = "";

    scheduleData.forEach((daySubjects, index) => {
        if (currentDate.getDay() === 0) currentDate.setDate(currentDate.getDate() + 1); // Bỏ Chủ Nhật
        const dateStr = `Ngày ${index + 1} (${currentDate.toLocaleDateString('vi-VN')})`;
        
        let dayHTML = `<div class="schedule-day"><div class="day-header">${dateStr}</div>`;
        let [h, m] = startTimeStr.split(":").map(Number);

        daySubjects.forEach((sub, idx) => {
            // Phát đề 5p
            addMinutes(h, m, 5); [h, m] = addMinutesResult;
            let start = formatTime(h, m);
            
            // Làm bài
            addMinutes(h, m, sub.time); [h, m] = addMinutesResult;
            let end = formatTime(h, m);

            dayHTML += `
                <div class="exam-row">
                    <div class="exam-time">${start} - ${end}</div>
                    <div class="exam-subject">${sub.name}</div>
                    <div style="font-size:0.85rem; color:#666">${sub.time}'</div>
                </div>
            `;
            
            // Giải lao nếu còn môn sau
            if (idx < daySubjects.length - 1) {
                addMinutes(h, m, 20); [h, m] = addMinutesResult;
                dayHTML += `<div class="exam-row" style="background:#fffbeb; color:#92400e; font-style:italic; font-size:0.9rem; justify-content:center;">-- Nghỉ giải lao 20 phút --</div>`;
            }
        });
        dayHTML += `</div>`;
        htmlContent += dayHTML;
        currentDate.setDate(currentDate.getDate() + 1);
    });
    container.innerHTML = htmlContent;
}

// === 4. CƠ CHẾ QUEUE & XUẤT EXCEL ===
function saveCurrentGrade() {
    if (!currentScheduleData) {
        alert("Chưa có lịch thi nào được tạo! Hãy nhấn 'Phân Tích & Tạo Lịch' trước.");
        return;
    }
    
    // Lấy tên khối từ select box
    const select = document.getElementById("gradeSelect");
    const gradeName = select.options[select.selectedIndex].text;
    
    // Đảm bảo dữ liệu phòng đã được tính
    if (currentRoomDetails.length === 0) analyzeRooms();

    // Đẩy vào hàng đợi xuất
    exportQueue.push({
        id: Date.now(),
        gradeName: gradeName,
        session: currentScheduleData.session,
        schedule: currentScheduleData.schedule,
        startDate: currentScheduleData.startDate,
        startTime: currentScheduleData.startTime,
        rooms: [...currentRoomDetails], // Copy array
        meta: {
            students: parseInt(document.getElementById("gradeClasses").value) * parseInt(document.getElementById("studentsPerClass").value),
            roomCount: currentRoomDetails.length
        }
    });

    updateQueueTable();
    alert(`Đã lưu "${gradeName}" vào danh sách! Bạn có thể chọn khối khác để tiếp tục.`);
}

function updateQueueTable() {
    const tbody = document.getElementById("queueList");
    tbody.innerHTML = "";
    
    if(exportQueue.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#999;">Chưa có khối nào được lưu.</td></tr>`;
        return;
    }

    exportQueue.forEach((item, index) => {
        tbody.innerHTML += `
            <tr>
                <td><strong>${item.gradeName}</strong></td>
                <td>${item.session==='morning'?'Sáng':'Chiều'}</td>
                <td>${item.meta.students}</td>
                <td>${item.meta.roomCount}</td>
                <td style="color:var(--success); font-weight:bold;">Sẵn sàng</td>
                <td><button class="btn-delete" onclick="removeFromQueue(${index})">Xoá</button></td>
            </tr>
        `;
    });
}

function removeFromQueue(index) {
    exportQueue.splice(index, 1);
    updateQueueTable();
}

// === HÀM XUẤT EXCEL ĐÃ SỬA LỖI TÊN BIẾN ===
function exportWholeSchoolExcel() {
    if (exportQueue.length === 0) {
        alert("Danh sách trống! Hãy lưu ít nhất 1 khối trước khi xuất.");
        return;
    }

    // 1. Sắp xếp lại danh sách: Sáng trước - Chiều sau
    exportQueue.sort((a, b) => {
        if (a.session === b.session) return 0;
        return a.session === 'morning' ? -1 : 1;
    });

    const wb = XLSX.utils.book_new();

    // --- SHEET 1: LỊCH THI TỔNG HỢP ---
    let scheduleData = [
        ["LỊCH THI TOÀN TRƯỜNG - NĂM HỌC 2024-2025"],
        ["Khối", "Ngày Thi", "Buổi", "Thời Gian", "Môn Thi", "Thời Lượng", "Ghi Chú"]
    ];

    exportQueue.forEach(grade => {
        let currentDate = new Date(grade.startDate);
        let [startH, startM] = grade.startTime.split(":").map(Number);
        
        grade.schedule.forEach(daySubjects => {
            if (currentDate.getDay() === 0) currentDate.setDate(currentDate.getDate() + 1);
            let dateStr = currentDate.toLocaleDateString('vi-VN');
            let h = startH, m = startM;

            daySubjects.forEach(sub => {
                addMinutes(h, m, 5); [h, m] = addMinutesResult;
                let tStart = formatTime(h, m);
                addMinutes(h, m, sub.time); [h, m] = addMinutesResult;
                let tEnd = formatTime(h, m);
                
                scheduleData.push([
                    grade.gradeName,
                    dateStr,
                    grade.session === 'morning' ? "Sáng" : "Chiều",
                    `${tStart} - ${tEnd}`,
                    sub.name,
                    `${sub.time} phút`,
                    "Phát đề trước 5p"
                ]);
                addMinutes(h, m, 20); [h, m] = addMinutesResult;
            });
            currentDate.setDate(currentDate.getDate() + 1);
        });
        scheduleData.push(["", "", "", "", "", "", ""]);
    });

    const wsSchedule = XLSX.utils.aoa_to_sheet(scheduleData);
    wsSchedule['!cols'] = [{wch:10}, {wch:15}, {wch:10}, {wch:15}, {wch:25}, {wch:10}, {wch:20}];
    XLSX.utils.book_append_sheet(wb, wsSchedule, "Lịch Thi Tổng Hợp");


    // --- SHEET 2: DANH SÁCH PHÒNG THI ---
    let roomData = [
        ["DANH SÁCH PHÒNG THI CHI TIẾT (Đã sắp xếp lại phòng)"],
        ["Khối", "Buổi Thi", "Tên Phòng", "Số Lượng HS", "Ghi Chú"]
    ];

    // Biến đếm phòng toàn cục cho từng buổi
    let morningRoomCounter = 1;
    let afternoonRoomCounter = 1;

    exportQueue.forEach(grade => {
        let firstRoomOfGrade = 0;
        let lastRoomOfGrade = 0;

        grade.rooms.forEach((r, index) => {
            // Xác định tên phòng mới dựa trên buổi thi
            let realRoomName = "";
            let currentCount = 0;

            if (grade.session === 'morning') {
                currentCount = morningRoomCounter;
                realRoomName = `Phòng ${morningRoomCounter.toString().padStart(2, '0')}`;
                morningRoomCounter++; 
            } else {
                currentCount = afternoonRoomCounter;
                // --- ĐÃ SỬA LỖI Ở DÒNG DƯỚI ĐÂY (afternoonRoomCount -> afternoonRoomCounter) ---
                realRoomName = `Phòng ${afternoonRoomCounter.toString().padStart(2, '0')}`;
                afternoonRoomCounter++; 
            }

            // Lưu lại phòng đầu và phòng cuối để làm báo cáo
            if (index === 0) firstRoomOfGrade = currentCount;
            if (index === grade.rooms.length - 1) lastRoomOfGrade = currentCount;

            roomData.push([
                grade.gradeName,
                grade.session === 'morning' ? "Sáng" : "Chiều",
                realRoomName, 
                r.count,
                `Thuộc DS ${grade.meta.students} HS`
            ]);
        });

        // Dòng tổng kết cho khối
        roomData.push([
            "", 
            "TỔNG KẾT KHỐI", 
            `Từ P${firstRoomOfGrade.toString().padStart(2,'0')} ➡ P${lastRoomOfGrade.toString().padStart(2,'0')}`, 
            `${grade.meta.students} HS`, 
            `Tổng ${grade.meta.roomCount} phòng`
        ]);
        roomData.push(["", "", "", "", ""]); 
    });

    const wsRooms = XLSX.utils.aoa_to_sheet(roomData);
    wsRooms['!cols'] = [{wch:10}, {wch:10}, {wch:15}, {wch:15}, {wch:30}];
    XLSX.utils.book_append_sheet(wb, wsRooms, "Chi Tiết Phòng Thi");

    // Xuất file
    XLSX.writeFile(wb, "Lich_Thi_Va_Phong_Thi_Toan_Truong_Final.xlsx");
}

// Helper Time
let addMinutesResult = [0, 0];
function addMinutes(h, m, val) {
    let date = new Date();
    date.setHours(h);
    date.setMinutes(m + val);
    addMinutesResult = [date.getHours(), date.getMinutes()];
}
function formatTime(h, m) {
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}