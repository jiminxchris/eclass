// bus.js

// ⚠️ 1단계에서 새로 배포한 GAS 웹 앱 URL로 변경하세요!
const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxgpfBBdfZiC9a15QTZTxFhckHxqm14EW9tHx1fb_qUO96rqMAdvvYGQiCKrjJM7GjmUQ/exec";

// 학생 데이터 (이름, 성별 포함)
let studentsData = []; // 예: [{name: '김', gender: '남', ...}, ...]

// 자리 구조
const TOTAL_SEATS = 28; // 7행 4열

// DOM 요소
const seatGrid = document.getElementById('seat-grid');
const btnAssign = document.getElementById('btn-assign');
const excludeListContainer = document.getElementById('exclude-list-container');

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

// --- 메인 함수 ---

/**
 * 1. 학생 데이터 불러오기
 */
async function fetchStudents() {
    try {
        const response = await fetch(`${GAS_WEB_APP_URL}?action=getStudents`);
        const data = await response.json();
        if (data.success) {
            studentsData = data.students; // 이름, 성별, 횟수 모두 저장
            console.log("학생 데이터 로드 성공:", studentsData);
            renderInitialSeats();
            renderExcludeList();
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        alert(`학생 데이터 로드 실패: ${error.message}`);
    }
}

/**
 * 2. 초기 좌석 UI 렌더링 (28개의 '좌석')
 */
function renderInitialSeats() {
    seatGrid.innerHTML = '';
    for (let i = 0; i < TOTAL_SEATS; i++) {
        const seatDiv = document.createElement('div');
        seatDiv.className = 'seat seat-bus-empty'; // 비어있는 버스 좌석 스타일
        seatDiv.textContent = '좌석';
        seatDiv.id = `seat-${i}`;
        seatGrid.appendChild(seatDiv);
    }
}

/**
 * 3. '제외 학생' 체크박스 리스트 렌더링
 */
function renderExcludeList() {
    excludeListContainer.innerHTML = '';
    studentsData.forEach(student => {
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = student.name;
        
        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(` ${student.name}`));
        excludeListContainer.appendChild(label);
    });
}

/**
 * 4. '배정' 버튼 클릭 핸들러
 */
function assignSeats() {
    // 4.1. 제외 학생 이름 목록 가져오기
    const excludedCheckboxes = excludeListContainer.querySelectorAll('input:checked');
    const excludedNames = new Set(); // Set을 사용하면 탐색이 빠름
    excludedCheckboxes.forEach(cb => excludedNames.add(cb.value));
    
    // 4.2. 배정 가능한 학생을 성별로 분리
    let availableMales = [];
    let availableFemales = [];

    studentsData.forEach(student => {
        if (!excludedNames.has(student.name)) {
            if (student.gender === '남') {
                availableMales.push(student.name);
            } else if (student.gender === '여') {
                availableFemales.push(student.name);
            }
        }
    });

    // 4.3. 성별 목록 셔플
    shuffle(availableMales);
    shuffle(availableFemales);

    // 4.4. 자리 배정 (스크린샷: 좌측 2열 여자, 우측 2열 남자)
    //    (0, 1, 4, 5, ...) -> 여자 / (2, 3, 6, 7, ...) -> 남자
    const allSeats = seatGrid.querySelectorAll('.seat');
    
    allSeats.forEach((seatDiv, index) => {
        const col = index % 4; // 0, 1, 2, 3
        
        let studentName = null;
        let seatClass = 'seat seat-bus-empty'; // 기본
        
        if (col < 2) { // 0, 1 (좌측 2열 -> 여자)
            studentName = availableFemales.shift(); // 배열에서 하나 뽑음
            if (studentName) {
                seatClass = 'seat seat-female';
            }
        } else { // 2, 3 (우측 2열 -> 남자)
            studentName = availableMales.shift();
            if (studentName) {
                seatClass = 'seat seat-male';
            }
        }
        
        seatDiv.textContent = studentName || '좌석';
        seatDiv.className = seatClass;
    });
}

// --- 이벤트 리스너 연결 ---
document.addEventListener('DOMContentLoaded', fetchStudents);
btnAssign.addEventListener('click', assignSeats);