import React, { useState } from 'react';
import { Navbar } from './Navbar';
import { HeroSection } from './HeroSection';
import { ServicesSection } from './ServicesSection';
import { CoursesSection } from './CoursesSection';
import { Quote3DSection } from './Quote3DSection';
import { QuoteLaserSection } from './QuoteLaserSection';
import { StudentProjectsSection } from './StudentProjectsSection';
import { PortfolioSection } from './PortfolioSection';
import { CertificateVerifySection } from './CertificateVerifySection';
import { FaqAndContactSection } from './FaqAndContactSection';
import { Footer } from './Footer';
import { CartDrawer } from './CartDrawer';
import { ProfileAndOrdersModal } from './ProfileAndOrdersModal';
import { AuthModal } from '../../components/AuthModal';
import { FloatingWhatsApp } from '../../components/FloatingWhatsApp';
import { InvoiceModal } from '../../components/InvoiceModal';
import { useApp } from '../../context/AppContext';
import { useData } from '../../context/DataContext';
import type { Order, PortalName } from '../../types';

interface ClientPortalProps {
  onSwitchPortal?: (portal: PortalName) => void;
  showPortalSwitcher?: boolean;
}

export const ClientPortal: React.FC<ClientPortalProps> = ({
  onSwitchPortal,
  showPortalSwitcher = true,
}) => {
  const { lang } = useApp();
  const { siteSettings } = useData();
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [recentOrder, setRecentOrder] = useState<Order | null>(null);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-botrix-navy text-slate-900 dark:text-slate-100">
      <Navbar
        onOpenAuth={() => setAuthOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        onSwitchPortal={onSwitchPortal}
        showPortalSwitcher={showPortalSwitcher}
      />

      <main>
        <HeroSection />
        <ServicesSection />
        <CoursesSection />
        <Quote3DSection />
        <QuoteLaserSection />
        <StudentProjectsSection />
        <PortfolioSection />
        <CertificateVerifySection />
        <FaqAndContactSection />
      </main>

      <Footer />
      <FloatingWhatsApp />

      <CartDrawer onOrderCreated={(ord) => setRecentOrder(ord)} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <ProfileAndOrdersModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <InvoiceModal
        order={recentOrder}
        onClose={() => setRecentOrder(null)}
        lang={lang}
        siteSettings={siteSettings}
      />
    </div>
  );
};
