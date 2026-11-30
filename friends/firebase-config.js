// Firebase 웹 앱 설정 (Firebase 콘솔 > 프로젝트 설정 > 내 앱 > 웹 앱의 firebaseConfig).
// 이 값들은 공개되어도 되는 식별자이고, 데이터는 firestore.rules가 지킨다. 비어 있으면 온라인 기능이 꺼진다.
export const firebaseConfig = null;

// 로컬 에뮬레이터로 시험할 때만 채운다: { auth: 'http://127.0.0.1:9199', firestore: ['127.0.0.1', 8181] }
export const emulator = null;
