import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Calculator, ExternalLink, X } from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import './DashboardLayout.css';

const ACCOUNTRA_URL ="https://reliable-axolotl-50147d.netlify.app/";

export const DashboardLayout = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isAccountraOpen, setIsAccountraOpen] = useState(false);

  const handleToggleAccountra = () => {
    setIsAccountraOpen((prev) => {
      const next = !prev;
      setIsSidebarCollapsed(next);
      return next;
    });
  };

  return (
    <div className="dashboard-shell">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isAccountraOpen={isAccountraOpen}
        onToggleAccountra={handleToggleAccountra}
      />

      <div className="dashboard-right-column">
        <Topbar
          isAccountraOpen={isAccountraOpen}
          onToggleAccountra={handleToggleAccountra}
        />

        <div className={`dashboard-content-split ${isAccountraOpen ? 'has-split' : ''}`}>
          <main className="dashboard-main-area">
            <Outlet />
          </main>

          {isAccountraOpen && (
            <aside className="dashboard-accountra-drawer">
              <div className="accountra-drawer-bar">
                <div className="accountra-drawer-label">
                  <Calculator size={16} />
                  <span>Accountra • Tax, TDS, GST & EMI Calculators</span>
                </div>

                <div className="accountra-drawer-controls">
                  <a
                    href={ACCOUNTRA_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="accountra-ext-link"
                  >
                    <ExternalLink size={13} />
                    <span>Full Tab</span>
                  </a>
                  <button
                    type="button"
                    className="accountra-drawer-close"
                    onClick={() => {
                      setIsAccountraOpen(false);
                      setIsSidebarCollapsed(false);
                    }}
                    title="Close Calculator"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <iframe
                src={ACCOUNTRA_URL}
                title="Accountra Financial Calculators"
                className="accountra-drawer-iframe"
              />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;