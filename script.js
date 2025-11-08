// script.js

// 2단계에서 복사한 Google Apps Script 웹 앱 URL을 여기에 붙여넣으세요!
const GAS_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxgpfBBdfZiC9a15QTZTxFhckHxqm14EW9tHx1fb_qUO96rqMAdvvYGQiCKrjJM7GjmUQ/exec"; 

// 로딩 스피너 엘리먼트
const loader = document.getElementById('loader');

// 버튼 엘리먼트 선택
const btnPresent = document.getElementById('btn-present');
const btnClassSeat = document.getElementById('btn-class-seat');
const btnBusSeat = document.getElementById('btn-bus-seat');
const btnGroup = document.getElementById('btn-group');

/**
 * Google Apps Script를 호출하는 공통 함수
 * @param {string} action - GAS의 doGet 함수로 전달할 action 파라미터
 */
async function callAppsScript(action) {
    // 로딩 시작
    loader.style.display = 'block';
    
    try {
        // GAS 웹 앱에 GET 요청을 보냅니다.
        const response = await fetch(`${GAS_WEB_APP_URL}?action=${action}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json(); // GAS가 보낸 JSON 응답을 파싱합니다.

        // 로딩 숨김
        loader.style.display = 'none';

        if (data.success) {
            // 성공 시, 받은 메시지나 데이터를 alert (또는 다른 UI)로 표시
            console.log("GAS 응답:", data);
            
            // 'getStudentList' 테스트용 (다른 버튼들도 동일하게 수정 가능)
            if (action === 'getStudentList') {
                 alert(`학생 명단:\n${data.students.join(', ')}`);
            } else {
                 alert(data.message); // GAS에서 보낸 메시지
            }
        } else {
            throw new Error(data.message); // GAS가 보낸 에러 메시지
        }
    } catch (error) {
        // 로딩 숨김
        loader.style.display = 'none';
        console.error("Apps Script 호출 중 오류:", error);
        alert(`오류가 발생했습니다: ${error.message}`);
    }
}

// 각 버튼에 클릭 이벤트 리스너 추가
// 'runPresentation' 대신 'getStudentList'를 호출하여 연결 테스트를 할 수 있습니다.
btnPresent.addEventListener('click', () => {
    // callAppsScript('runPresentation');
    callAppsScript('getStudentList'); // <-- 테스트용: 학생 명단을 잘 가져오는지 확인
});

btnClassSeat.addEventListener('click', () => {
    callAppsScript('runClassSeating');
});

btnBusSeat.addEventListener('click', () => {
    callAppsScript('runBusSeating');
});

btnGroup.addEventListener('click', () => {
    callAppsScript('runGrouping');
});