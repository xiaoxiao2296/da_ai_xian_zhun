import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { loadConfigFromFiles } from './data/configLoader';
import './styles/global.css';
import './styles/responsive.css';

// 启动前尝试加载 public/data/*.csv 外部配置（不存在则使用内置默认）
loadConfigFromFiles().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
