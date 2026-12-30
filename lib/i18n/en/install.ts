// The install and notifications prompt (app/InstallBanner.tsx). Own file: the prompt is reachable
// from the root layout and the app dictionaries would add 77 KB to every server function.
export const INSTALL_EN = {
  label: ['Notifications', 'Install the app'],
  title: ['Turn on notifications', 'Add it to your home screen'],
  sub: ['One last step', 'PROPERWISE, as an app'],
  notify: (tab: string) => `For anything with a due date: ENFIA, unpaid rent, leases and bills. Turn them off any time in the “${tab}” tab.`,
  prompt: 'Opens with one tap, full screen and without an address bar. Handy when you photograph a bill on the spot.',
  ios: ['Tap ', 'Share', ' in the browser bar, then ', '“Add to Home Screen”', '. On iPhone, that is the only way to get notifications about due dates.'],
  opening: 'Opening…', open: 'Turn on', install: 'Install', notNow: 'Not now', ok: 'OK',
} as const;
