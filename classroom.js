// classroom.js

// ⚠️ 본인의 GAS 웹 앱 URL로 변경하세요!
const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxgpfBBdfZiC9a15QTZTxFhckHxqm14EW9tHx1fb_qUO96rqMAdvvYGQiCKrjJM7GjmUQ/exec";

// 학생 데이터
let studentsData = [];
// ⬇️ [수정] 레이아웃 객체를 동적으로 생성하기 위해 'let'으로 변경
let layout = {}; 
let currentSeating = []; // 현재 배정된 학생 이름 배열 (동적)

// DOM 요소
const seatGrid = document.getElementById('seat-grid');
const btnAssign = document.getElementById('btn-assign');
const btnSave = document.getElementById('btn-save');

// --- 헬퍼 함수 ---
/**
 * Fisher-Yates (Knuth) 셔플
 */
function shuffle(array) {
    let m = array.length, t, i;
    while (m) {
        i = Math.floor(Math.random() * m--);
        t = array[m];
        array[m] = array[i];
        array[i] = t;
    }
    return array;
}

/**
 * Apps Script로 POST 요청을 보내는 공용 함수
 */
async function postDataToAppsScript(action, payload = {}) {
    try {
        const response = await fetch(GAS_WEB_APP_URL, {
            method: 'POST',
            // ⬅️ headers: { ... } 블록을 통째로 삭제
            body: JSON.stringify({ action, ...payload })
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        if (data.success) {
            alert(data.message);
        } else {
            throw new Error(data.message);
        }
        return data;
    } catch (error) {
        alert(`데이터 처리 실패: ${error.message}`);
        console.error("Post Data Error:", error);
        return { success: false };
    }
}

// --- ⬇️ [신규] 레이아웃 생성 함수 ---
/**
 * 학생 수에 따라 동적으로 자리 배치 레이아웃 객체를 생성
 * @param {number} studentCount - 실제 학생 수
 */
function generateLayout(studentCount) {
    const cols = 6; // 6분단(열)은 고정
    let studentRows = 4; // 기본 4행 (24석)
    
    // 학생 수에 따라 행 수 결정
    if (studentCount > 30) {
        studentRows = 6; // 31~36명 (36석)
    } else if (studentCount > 24) {
        studentRows = 5; // 25~30명 (30석)
    }
    // (그 외 1~24명은 4행)

    const totalSeats = studentRows * cols; // 실제 학생 자리 수 (예: 24)

    // 칠판(1행) + 교사석(1행) + 학생석(studentRows)
    const totalGridRows = studentRows + 2; 
    
    // 자리 이름 배열 동적 생성
    let seatNames = [];
    
    // 1행: 칠판
    seatNames.push('칠판');
    
    // 2행: 선생님 책상 + 빈칸
    seatNames.push('선생님 책상');
    for (let i = 0; i < cols - 1; i++) {
        seatNames.push('spacer');
    }
    
    // 3행~: 학생 좌석 (seat-1, seat-2, ...)
    let seatCounter = 1;
    for (let r = 0; r < studentRows; r++) {
        for (let c = 0; c < cols; c++) {
            seatNames.push(`seat-${seatCounter++}`);
        }
    }

    // 전역 layout 객체에 할당
    layout = {
        rows: totalGridRows, // CSS 그리드용 총 행 수
        cols: cols,          // CSS 그리드용 총 열 수
        studentRows: studentRows, // 실제 학생 행 수
        totalSeats: totalSeats,   // 실제 학생 좌석 수
        seatNames: seatNames      // 렌더링에 사용할 이름 배열
    };

    console.log(`학생 ${studentCount}명 -> ${studentRows}x${cols} (${totalSeats}석) 레이아웃 생성`);
}


// --- 메인 함수 (수정됨) ---
/**
 * 1. 학생 데이터 불러오기
 */
async function fetchStudents() {
    try {
        const response = await fetch(`${GAS_WEB_APP_URL}?action=getStudents`);
        const data = await response.json();
        if (data.success) {
            studentsData = data.students.map(s => s.name); 
            console.log(`학생 ${studentsData.length}명 데이터 로드 성공`);

            // ⬇️ [수정] 레이아웃을 먼저 생성
            generateLayout(studentsData.length);
            
            // ⬇️ [수정] 그 다음, 생성된 레이아웃으로 렌더링
            renderInitialSeats(); 
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        alert(`학생 데이터 로드 실패: ${error.message}`);
    }
}

/**
 * 2. 초기 자리 UI 렌더링 (layout.seatNames 기반)
 */
function renderInitialSeats() {
    seatGrid.innerHTML = ''; // 그리드 비우기
    
    // 동적으로 생성된 layout.seatNames 배열을 기반으로 UI 생성
    layout.seatNames.forEach((seatType) => {
        const seatDiv = document.createElement('div');
        seatDiv.className = 'seat'; // 공용 클래스

        if (seatType === '칠판') {
            seatDiv.classList.add('seat-label', 'seat-label-board');
            seatDiv.textContent = '칠판';
            seatDiv.style.gridColumn = `1 / ${layout.cols + 1}`; // ⬇️ 동적으로 6칸 차지
        } else if (seatType === '선생님 책상') {
            seatDiv.classList.add('seat-label', 'seat-label-teacher');
            seatDiv.textContent = '선생님 책상';
        } else if (seatType === 'spacer') {
            seatDiv.classList.add('seat-spacer'); // 투명한 빈칸
        } else {
            // 실제 학생 자리 (seat-1 ~ seat-X)
            seatDiv.classList.add('seat-empty');
            seatDiv.id = seatType; 
            seatDiv.textContent = '학생 책상';
        }
        seatGrid.appendChild(seatDiv);
    });
}

/**
 * 3. '배정' 버튼 클릭 핸들러
 */
function assignSeats() {
    if (studentsData.length === 0) {
        alert("학생 데이터가 없습니다.");
        return;
    }
    
    // ⬇️ [수정] 동적으로 생성된 layout.totalSeats와 비교
    if (studentsData.length > layout.totalSeats) {
        alert(`오류: 학생 수(${studentsData.length}명)가 총 좌석 수(${layout.totalSeats}석)보다 많습니다.`);
        return;
    }

    const shuffledStudents = shuffle([...studentsData]);
    currentSeating = [];

    // ⬇️ [수정] 동적으로 생성된 layout.totalSeats 만큼 루프
    for (let i = 0; i < layout.totalSeats; i++) {
        const studentName = shuffledStudents[i] || "빈자리"; 
        currentSeating.push(studentName);
    }
    
    renderAssignedSeats();
}

/**
 * 4. 배정된 결과를 UI에 렌더링
 */
function renderAssignedSeats() {
    let seatIndex = 0; // currentSeating 배열의 인덱스

    layout.seatNames.forEach(seatType => {
        if (seatType.startsWith('seat-')) {
            const seatDiv = document.getElementById(seatType);
            if (seatDiv) {
                const studentName = currentSeating[seatIndex];
                seatDiv.textContent = studentName;
                
                if (studentName === "빈자리") {
                    seatDiv.className = 'seat seat-empty';
                } else {
                    seatDiv.className = 'seat seat-filled';
                }
                seatIndex++;
            }
        }
    });
}

/**
 * 5. '저장' 버튼 클릭 핸들러
 */
function saveSeating() {
    if (currentSeating.length === 0) {
        alert("먼저 '배정' 버튼을 눌러 자리를 배정해 주세요.");
        return;
    }
    
    // ⬇️ [수정] 저장 시에도 동적 layout 정보(학생 행/열)를 전송
    postDataToAppsScript('saveClassroom', { 
        seating: currentSeating, // 학생 이름 배열 (1D)
        layout: { 
            rows: layout.studentRows, // 예: 4 (학생 행 수)
            cols: layout.cols         // 예: 6 (열 수)
        } 
    });
}

// --- 이벤트 리스너 연결 ---
document.addEventListener('DOMContentLoaded', fetchStudents);
btnAssign.addEventListener('click', assignSeats);
btnSave.addEventListener('click', saveSeating);