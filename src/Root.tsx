import App from './App';
import { Dashboard } from './Dashboard';
import { PublicTest } from './PublicTest';

const host = window.location.hostname;
const isLocal =
  host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host.endsWith('.local');

const publicMatch = window.location.pathname.match(/^\/t\/([a-z0-9]{6,16})\/?$/i);
const dashboardMatch = window.location.pathname.match(/^\/d\/([a-z0-9]{6,16})\/?$/i);

export function Root() {
  if (publicMatch) return <PublicTest id={publicMatch[1].toLowerCase()} />;
  if (dashboardMatch) return <Dashboard id={dashboardMatch[1].toLowerCase()} />;

  if (!isLocal && window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
    return (
      <div className="public-shell">
        <div className="public-note">这个地址没有对应的测试，检查一下链接有没有复制完整。</div>
      </div>
    );
  }

  return <App />;
}
