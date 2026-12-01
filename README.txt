꼬물탐험대

1. Firebase 콘솔(https://console.firebase.google.com/)에서 새 프로젝트를 생성합니다.
2. Authentication에서 [이메일/비밀번호] 및 [Google] 로그인 제공업체를 활성화합니다.
3. Firestore Database를 생성합니다.
4. 프로젝트 설정에서 웹 앱을 추가하고 발급된 firebaseConfig 값을 firebase-config.js에 입력합니다.
5. ES 모듈 및 Google 로그인은 file:// 에서 동작하지 않으므로 로컬 서버(예: localhost) 또는 HTTPS 환경에서 실행하세요.

※ 음성 입력은 Chrome/Safari의 음성 인식을 사용하며, https 또는 localhost 환경에서 마이크 권한을 허용해야 합니다.
