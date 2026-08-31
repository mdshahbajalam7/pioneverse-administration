importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'FIREBASE_CONFIG') return;

  // Guard: only initialize once
  if (firebase.apps.length) return;

  firebase.initializeApp(event.data.config);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const { title, body, icon } = payload.notification || {};
    self.registration.showNotification(title || 'Strudcom', {
      body: body || '',
      icon: icon || '/SCPL LOGO.png',
      badge: '/SCPL LOGO.png',
      data: payload.data,
    });
  });
});
