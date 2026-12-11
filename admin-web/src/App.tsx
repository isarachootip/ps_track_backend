import { useEffect, useState } from 'react';
import { adminApi } from './api/client';
import type { AuthUser } from './api/types';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let active = true;
    adminApi
      .refresh()
      .then((session) => {
        if (active && session.user.role === 'ADMIN') {
          setUser(session.user);
        }
      })
      .catch(() => {
        // No active session cookie — stay on login page.
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    await adminApi.logout();
    setUser(null);
  }

  if (booting) {
    return (
      <div className="login-shell">
        <p className="muted">กำลังตรวจสอบเซสชัน...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onAuthenticated={setUser} />;
  }

  return <DashboardPage user={user} onLogout={() => void handleLogout()} />;
}
