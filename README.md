# UCDC 일정·출석 관리 앱

설치 없이 브라우저에서 바로 열 수 있는 정적 웹앱입니다.

## 실행

`index.html` 파일을 브라우저로 열면 바로 사용할 수 있습니다.

## 저장 방식

- 기본 데이터는 브라우저에 임시 저장됩니다.
- Firebase 설정값을 `app.js`에 넣으면 Realtime Database와 실시간으로 연결됩니다.
- Google 로그인 후 `admins/{uid}: true`로 등록된 계정만 출석과 명단을 수정할 수 있습니다.

## Firebase 연결 순서

1. Firebase Console에서 새 프로젝트를 만듭니다.
2. Realtime Database를 생성합니다.
3. Authentication에서 Google 로그인을 사용 설정합니다.
4. 웹 앱을 추가해서 Firebase 설정값을 확인합니다.
5. `app.js` 상단의 `FIREBASE_CONFIG`에 설정값을 넣습니다.
6. Realtime Database에 `ucdc-2026/admins/관리자UID` 값을 `true`로 추가합니다.
7. `firebase-database-rules.current-app.json` 규칙을 Realtime Database Rules에 적용합니다.

필요한 값:

- apiKey
- authDomain
- databaseURL
- projectId
- appId

권장 저장 경로:

```text
ucdc-2026
```

## Realtime Database 규칙 예시

처음 테스트할 때는 `firebase-database-rules.test.json`의 규칙을 사용할 수 있습니다.

단, 이 규칙은 테스트용입니다. 링크를 아는 사람이 데이터를 읽고 쓸 수 있으므로 실제 운영 전에는 로그인 기능이나 비밀번호 방식 같은 접근 제한을 추가하는 것이 좋습니다.

규칙 파일은 세 가지로 나눠두었습니다.

- `firebase-database-rules.test.json`: 가장 빠른 테스트용
- `firebase-database-rules.current-app.json`: 실제 앱 권장 규칙. 누구나 읽을 수 있고 관리자만 수정 가능
- `firebase-database-rules.recommended-auth.json`: `current-app`과 같은 관리자 전용 쓰기 규칙

## 용량 관리

React, Vite, npm 패키지를 사용하지 않았습니다. 앱 파일은 HTML/CSS/JS만으로 구성되어 있고, Firebase 모듈은 연결할 때만 공식 CDN에서 불러옵니다.
