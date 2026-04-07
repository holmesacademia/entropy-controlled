import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '../App';
import './index.css';

// Polyfill for Promise.withResolvers required by pdfjs-dist v4.4+
// @ts-ignore
if (typeof Promise.withResolvers === 'undefined') {
  // @ts-ignore
  Promise.withResolvers = function () {
    let resolve, reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
