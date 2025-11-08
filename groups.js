// groups.js

// ⚠️ 1단계에서 새로 배포한 GAS 웹 앱 URL로 변경하세요!
const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxgpfBBdfZiC9a15QTZTxFhckHxqm14EW9tHx1fb_qUO96rqMAdvvYGQiCKrjJM7GjmUQ/exec";

// 학생 데이터 (이름, 성별 포함)
let studentsData = []; // 예: [{name: '김', gender: '남', ...}, ...]

// 선택된 옵션
let selectedGroupSize = 4;
let selectedMethod = 'mixed'; // 'mixed' 또는 'gender'

// DOM 요소
const btnGroup = document.getElementById('btn-group');
const groupsResultContainer = document.getElementById('groups-result-container');
const groupSizeOptions = document.getElementById('group-size-options');
const groupMethodOptions = document.getElementById('group-method-options');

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
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        alert(`학생 데이터 로드 실패: ${error.message}`);
    }
}

/**
 * 2. 옵션 버튼 클릭 처리 (공용)
 */
function handleOptionClick(event, optionType) {
    const clickedButton = event.target.closest('.option-btn');
    if (!clickedButton) return;

    const value = clickedButton.dataset.value;
    
    // 버튼 그룹 선택자
    const parentContainer = optionType === 'size' ? groupSizeOptions : groupMethodOptions;

    // 1. 'selected' 클래스 관리
    parentContainer.querySelectorAll('.option-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    clickedButton.classList.add('selected');

    // 2. 값 업데이트
    if (optionType === 'size') {
        selectedGroupSize = parseInt(value, 10);
        console.log("모둠원 수 변경:", selectedGroupSize);
    } else {
        selectedMethod = value;
        console.log("구성 방식 변경:", selectedMethod);
    }
}

/**
 * 3. '모둠 편성하기' 버튼 클릭 핸들러
 */
function makeGroups() {
    if (studentsData.length === 0) {
        alert("학생 데이터가 없습니다.");
        return;
    }

    let studentsToGroup = [...studentsData]; // 원본 훼손 방지
    let finalGroups = []; // 최종 결과물 (2D 배열)

    if (selectedMethod === 'mixed') {
        // '혼성' 편성
        shuffle(studentsToGroup);
        finalGroups = createGroupsFromList(studentsToGroup, selectedGroupSize);
        
    } else if (selectedMethod === 'gender') {
        // '같은 성별' 편성
        const males = studentsToGroup.filter(s => s.gender === '남');
        const females = studentsToGroup.filter(s => s.gender === '여');
        
        shuffle(males);
        shuffle(females);
        
        const maleGroups = createGroupsFromList(males, selectedGroupSize);
        const femaleGroups = createGroupsFromList(females, selectedGroupSize);
        
        finalGroups = [...maleGroups, ...femaleGroups]; // 남자 모둠 + 여자 모둠
    }

    renderGroups(finalGroups);
}

/**
 * 4. [헬퍼] 1D 학생 목록을 2D 모둠 목록으로 변환
 */
function createGroupsFromList(studentList, size) {
    const groups = [];
    let currentGroup = [];
    
    studentList.forEach(student => {
        currentGroup.push(student.name);
        if (currentGroup.length >= size) {
            groups.push(currentGroup);
            currentGroup = []; // 다음 모둠으로
        }
    });

    // 남은 학생들 처리 (인원수 미달 모둠)
    if (currentGroup.length > 0) {
        // 마지막 모둠에 붙이거나 새 모둠으로
        if (groups.length > 0) {
            // 남은 인원이 (모둠크기/2) 보다 작으면 마지막 모둠에 합침
            if (currentGroup.length < size / 2 && groups.length > 0) {
                groups[groups.length - 1].push(...currentGroup);
            } else {
                groups.push(currentGroup);
            }
        } else {
            groups.push(currentGroup);
        }
    }
    
    return groups;
}

/**
 * 5. 편성된 모둠을 UI에 렌더링
 */
function renderGroups(groups) {
    groupsResultContainer.innerHTML = ''; // 결과 창 비우기

    if (groups.length === 0) {
        groupsResultContainer.textContent = "편성된 모둠이 없습니다.";
        return;
    }
    
    // (스크린샷처럼 보이도록) 모둠 번호 순서대로 셔플
    shuffle(groups); 

    groups.forEach((group, index) => {
        const groupBox = document.createElement('div');
        groupBox.className = 'group-box';
        
        const title = document.createElement('h3');
        title.textContent = `모둠 ${index + 1}`;
        groupBox.appendChild(title);
        
        group.forEach(studentName => {
            const nameP = document.createElement('p');
            nameP.textContent = studentName;
            groupBox.appendChild(nameP);
        });
        
        groupsResultContainer.appendChild(groupBox);
    });
}

// --- 이벤트 리스너 연결 ---
document.addEventListener('DOMContentLoaded', fetchStudents);
btnGroup.addEventListener('click', makeGroups);

// 옵션 버튼들에 이벤트 리스너 연결
groupSizeOptions.addEventListener('click', (e) => handleOptionClick(e, 'size'));
groupMethodOptions.addEventListener('click', (e) => handleOptionClick(e, 'method'));