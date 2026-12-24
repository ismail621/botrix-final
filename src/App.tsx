import React, { useEffect, useState } from 'react';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { CartProvider } from './context/CartContext';
import { ClientPortal } from './portals/client/ClientPortal';
import { ManagerPortal } from './portals/manager/ManagerPortal';
import { AdminPortal } from './portals/admin/AdminPortal';
import type { PortalName } from './types';

function detectPortalFromUrl(): PortalName {
  const envPortal = (import.meta.env.VITE_PORTAL as string | undefined)?.toLowerCase();
  if (envPortal === 'client' || envPortal === 'manager' || envPortal === 'admin') {
    return envPortal;
  }
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/manager')) return 'manager';
  if (path.startsWith('/admin')) return 'admin';
  return 'client';
}

const PortalRouter: React.FC = () => {
  const lockedPortal = (import.meta.env.VITE_PORTAL as string | undefined)?.toLowerCase();
  const isLocked =
    lockedPortal === 'client' || lockedPortal === 'manager' || lockedPortal === 'admin';

  const [portal, setPortal] = useState<PortalName>(() => detectPortalFromUrl());

  useEffect(() => {
    if (isLocked) return;
    const onPop = () => setPortal(detectPortalFromUrl());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [isLocked]);

  const switchPortal = (target: PortalName) => {
    if (isLocked) return;
    const path = target === 'client' ? '/' : `/${target}`;
    window.history.pushState({}, '', path);
    setPortal(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (portal === 'manager') {
    return <ManagerPortal onSwitchPortal={switchPortal} showPortalSwitcher={!isLocked} />;
  }
  if (portal === 'admin') {
    return <AdminPortal onSwitchPortal={switchPortal} showPortalSwitcher={!isLocked} />;
  }
  return <ClientPortal onSwitchPortal={switchPortal} showPortalSwitcher={!isLocked} />;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <AuthProvider>
        <DataProvider>
          <CartProvider>
            <PortalRouter />
          </CartProvider>
        </DataProvider>
      </AuthProvider>
    </AppProvider>
  );
};

export default App;
