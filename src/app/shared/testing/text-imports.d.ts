// Specs import templates as text: `import html from './x.html' with { loader: 'text' };`
// (esbuild text loader of the Angular build). Not part of the app build (tsconfig.app.json
// excludes testing folders).
declare module '*.html' {
  const text: string;
  export default text;
}
