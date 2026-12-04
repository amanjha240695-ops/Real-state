import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  FileCheck2,
  ShieldCheck,
  Search,
  ArrowRight,
} from 'lucide-react';
import appointmentService from '../../features/appointments/appointmentService';
import './BuyerWorkspace.css';

export const BuyerDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadBuyerOverview = useCallback(async () => {
    try {
      setLoading(true);
      const res = await appointmentService.getMyAppointments().catch(() => ({ data: [] }));
      const list = res?.data?.appointments || res?.appointments || res?.data || [];
      setAppointments(Array.isArray(list) ? list : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBuyerOverview();
  }, [loadBuyerOverview]);

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const lockedDeals = appointments.filter((a) => a.status === 'DEAL_LOCKED');
  const totalEscrowPaid = appointments.reduce((sum, a) => {
    if (['CONFIRMED', 'DEAL_LOCK_PENDING_BUYER', 'DEAL_LOCKED'].includes(a.status)) {
      return sum + (Number(a.buyerPayment?.paidAmount) || 0);
    }
    return sum;
  }, 0);

  return (
    <div className="buyer-module-page">
      <div className="buyer-module-header">
        <div>
          <h1 className="buyer-module-title">Buyer Overview & Escrow Hub</h1>
          <p className="buyer-module-subtitle">
            Track scheduled property visits, refundable 5% escrow tokens, and legal deeds.
          </p>
        </div>

        <Link to="/properties" className="buyer-btn-primary">
          <Search size={15} />
          <span>Explore Properties</span>
        </Link>
      </div>

      <div className="buyer-kpi-grid">
        <div className="buyer-kpi-card">
          <div className="buyer-kpi-icon is-blue">
            <CalendarCheck size={20} />
          </div>
          <div>
            <span className="buyer-kpi-label">Total Site Visits</span>
            <strong className="buyer-kpi-value">{appointments.length}</strong>
          </div>
        </div>

        <div className="buyer-kpi-card">
          <div className="buyer-kpi-icon is-green">
            <FileCheck2 size={20} />
          </div>
          <div>
            <span className="buyer-kpi-label">Locked Property Deals</span>
            <strong className="buyer-kpi-value">{lockedDeals.length}</strong>
          </div>
        </div>

        <div className="buyer-kpi-card">
          <div className="buyer-kpi-icon is-amber">
            <ShieldCheck size={20} />
          </div>
          <div>
            <span className="buyer-kpi-label">Escrow Committed</span>
            <strong className="buyer-kpi-value">{formatINR(totalEscrowPaid)}</strong>
          </div>
        </div>
      </div>

      <div className="buyer-panel-card">
        <div className="buyer-panel-top">
          <h2>Quick Actions</h2>
        </div>
        <div className="buyer-actions-row">
          <Link to="/buyer/my-appointments" className="buyer-btn-primary">
            <span>Manage Site Visits & Chat</span>
            <ArrowRight size={15} />
          </Link>
          <Link to="/buyer/my-deals" className="buyer-btn-outline">
            <span>View Locked Deals</span>
          </Link>
          <Link to="/buyer/my-agreements" className="buyer-btn-outline">
            <span>Legal Sale Agreements</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default BuyerDashboard;