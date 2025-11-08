// present.js
// ⚠️ 본인의 GAS 웹 앱 URL로 변경하세요!
const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxgpfBBdfZiC9a15QTZTxFhckHxqm14EW9tHx1fb_qUO96rqMAdvvYGQiCKrjJM7GjmUQ/exec";

// --- 전역 변수 ---
let studentsData = []; // 전체 학생 데이터 (로컬 캐시)
let currentPickedStudent = null; // ⬅️ 중요: 현재 뽑혔지만 '확정'되지 않은 학생

// --- DOM 요소 선택 ---
const presenterDisplay = document.getElementById('presenter-display');
const btnPick = document.getElementById('btn-pick');
const btnPass = document.getElementById('btn-pass'); // '통과' 버튼
const studentListContainer = document.getElementById('student-list-container');
const btnReset = document.getElementById('btn-reset');
const btnSave = document.getElementById('btn-save');

// --- 페이지 로드 시 초기화 ---
document.addEventListener('DOMContentLoaded', fetchStudents);

// --- 1. GAS와 통신하는 공통 함수 (이전과 동일) ---

/**
 * GAS에서 학생 데이터를 불러오는 함수 (GET)
 */
async function fetchStudents() {
    try {
        const response = await fetch(`${GAS_WEB_APP_URL}?action=getStudents`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        
        if (data.success) {
            studentsData = data.students;
            console.log("학생 데이터 로드 성공:", studentsData);
            renderStudentList(); // UI에 학생 목록 렌더링
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        alert(`학생 데이터 로드 실패: ${error.message}`);
        console.error("Fetch Students Error:", error);
    }
}

/**
 * GAS로 데이터를 저장/초기화 요청 (POST)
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
            return data;
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        alert(`데이터 처리 실패: ${error.message}`);
        console.error("Post Data Error:", error);
        return { success: false, message: error.message };
    }
}

// --- 2. UI 렌더링 함수 (이전과 동일) ---

/**
 * 현재 studentsData 배열을 기반으로 학생 목록을 UI에 그림
 */
function renderStudentList() {
    studentListContainer.innerHTML = ''; // 기존 목록 비우기
    studentsData.sort((a, b) => a.name.localeCompare(b.name)) // 가나다순 정렬
    .forEach(student => {
        const item = document.createElement('div');
        item.className = 'student-item';
        item.textContent = `${student.name} (${student.count}회)`;
        studentListContainer.appendChild(item);
    });
}

// --- 3. 이벤트 핸들러 (로직 대폭 수정) ---

/**
 * '발표자 추첨' 버튼 클릭 시
 */
function handlePickPresenter() {
    if (studentsData.length === 0) {
        presenterDisplay.textContent = "학생 명단이 없습니다.";
        return;
    }

    // 1. [로직 변경] '이전' 발표자 횟수 확정
    //    (currentPickedStudent가 null이 아니면, '통과'하지 않고 발표한 것으로 간주)
    if (currentPickedStudent) {
        const studentIndex = studentsData.findIndex(s => s.name === currentPickedStudent.name);
        if (studentIndex !== -1) {
            studentsData[studentIndex].count++; // ⬅️ 여기서 횟수 증가!
            console.log(`${currentPickedStudent.name} 학생 횟수 1 증가 (확정)`);
        }
    }

    // 2. '새' 발표자 가중치 추첨 (이전과 동일)
    let weightedList = [];
    const maxCount = Math.max(...studentsData.map(s => s.count), 0);
    studentsData.forEach(student => {
        const weight = (maxCount - student.count) + 1;
        for (let i = 0; i < weight; i++) {
            weightedList.push(student);
        }
    });

    const pickedStudent = weightedList[Math.floor(Math.random() * weightedList.length)];

    // 3. [로직 변경] '새' 발표자를 '임시' 저장 (아직 횟수 증가 안 함)
    currentPickedStudent = pickedStudent; // 객체 자체를 저장

    // 4. UI 업데이트
    presenterDisplay.textContent = `발표자 : ${pickedStudent.name}`;
    renderStudentList(); // (이전 학생의 횟수가 반영된 리스트를 새로 그림)
}

/**
 * '통과' 버튼 클릭 시 (새 핸들러)
 */
function handlePass() {
    if (currentPickedStudent) {
        console.log(`${currentPickedStudent.name} 학생이 '통과'했습니다. (횟수 증가 없음)`);
        
        // 1. 현재 뽑힌 학생을 '없음' 상태로 되돌림 (횟수 증가 로직 건너뜀)
        currentPickedStudent = null; 
        
        // 2. UI 초기화
        presenterDisplay.textContent = `발표자 : ? (통과)`;
    } else {
        // 뽑힌 학생이 없을 때 '통과'를 누른 경우
        alert("먼저 '발표자 추첨'을 실행해 주세요.");
    }
}

/**
 * '발표 횟수 초기화' 버튼 클릭 시
 */
async function handleResetCounts() {
    if (!confirm("정말 모든 학생의 발표 횟수를 0으로 초기화하시겠습니까?")) {
        return;
    }

    const result = await postDataToAppsScript('resetPresentationCounts');
    if (result.success) {
        // 로컬 데이터도 0으로 초기화
        studentsData.forEach(s => s.count = 0);
        currentPickedStudent = null; // ⬅️ 현재 뽑힌 학생 정보도 리셋
        presenterDisplay.textContent = `발표자 : ?`; // ⬅️ UI도 리셋
        renderStudentList(); // UI 업데이트
    }
}

/**
 * '발표 횟수 저장' 버튼 클릭 시
 */
async function handleSaveCounts() {
    // ⚠️ 중요: 현재 뽑힌 학생(currentPickedStudent)은 아직 횟수가 확정되지 않았습니다.
    // '저장' 버튼은 현재 '확정된' 횟수(studentsData)만 저장하는 것이 안전합니다.
    if (currentPickedStudent) {
        alert(`현재 뽑힌 '${currentPickedStudent.name}' 학생은 아직 횟수가 반영되지 않았습니다. '다음 추첨'이나 '통과'를 눌러 확정해 주세요. 현재까지의 횟수만 저장됩니다.`);
    }

    const countsToSave = studentsData.reduce((acc, student) => {
        acc[student.name] = student.count;
        return acc;
    }, {});
    
    await postDataToAppsScript('savePresentationCounts', { counts: countsToSave });
}

// --- 4. 이벤트 리스너 연결 (수정) ---
btnPick.addEventListener('click', handlePickPresenter);
btnPass.addEventListener('click', handlePass); // ⬅️ 'btn-toggle-stats' 대신 'btn-pass' 연결
btnReset.addEventListener('click', handleResetCounts);
btnSave.addEventListener('click', handleSaveCounts);