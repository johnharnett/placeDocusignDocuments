// Minimal shims to avoid adding @types/node and package installs
// These keep the TS compiler happy and let us type our code gradually.

/* eslint-disable @typescript-eslint/no-explicit-any */

declare module 'docusign-esign' {
  const mod: any;
  export = mod;
}
