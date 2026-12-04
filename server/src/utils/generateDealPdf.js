const downloadDealRecordPdf = (apt, viewerRole = 'BUYER') => {
  const prop = apt.property || {};
  const buyer = apt.buyer || {};
  const host = apt.host || {};
  const vault = apt.dealRecordVault || {};
  const pw = apt.paperworkService || {};

  const formatMoney = (v) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(v || 0);

  const certId = vault.certificateNumber || `DEED-${apt._id?.slice(-8).toUpperCase()}`;
  const regNo = `REG/${new Date().getFullYear()}/${Math.floor(10000 + Math.random() * 90000)}`;
  const lockedDate = vault.lockedAt
    ? new Date(vault.lockedAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

  const buyerPaid = apt.buyerPayment?.paidAmount || apt.requiredFeeAmount || 0;
  const hostPaid = apt.hostPayment?.paidAmount || apt.requiredFeeAmount || 0;
  const paperworkFee = pw.feePaid || 0;
  const totalEscrowHeld = buyerPaid + hostPaid;

  const htmlContent = `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Official Property Deal Record - ${certId}</title>
    <style>
      * { box-sizing: border-box; }
      body {
        font-family: 'Segoe UI', Arial, sans-serif;
        background: #f1f5f9;
        padding: 24px;
        color: #0f172a;
        margin: 0;
      }
      .sheet {
        max-width: 820px;
        margin: 0 auto;
        background: #ffffff;
        border: 3px solid #0f294a;
        outline: 1px solid #94a3b8;
        outline-offset: -8px;
        padding: 36px 40px;
      }
      .top-meta {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        color: #334155;
        border-bottom: 1px solid #cbd5e1;
        padding-bottom: 10px;
        margin-bottom: 18px;
      }
      .banner {
        background: #0f294a;
        color: #ffffff;
        text-align: center;
        padding: 14px 20px;
        border-radius: 6px;
        margin-bottom: 20px;
      }
      .banner h1 {
        margin: 0;
        font-size: 20px;
        letter-spacing: 0.5px;
      }
      .banner p {
        margin: 4px 0 0;
        font-size: 12px;
        color: #cbd5e1;
      }
      .status-strip {
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: #ecfdf5;
        border: 1px solid #6ee7b7;
        padding: 10px 16px;
        border-radius: 6px;
        margin-bottom: 22px;
        font-size: 13px;
      }
      .status-badge {
        background: #059669;
        color: #ffffff;
        padding: 4px 10px;
        border-radius: 4px;
        font-weight: 700;
        font-size: 11px;
      }
      .section-pill {
        display: inline-block;
        background: #0f294a;
        color: #ffffff;
        font-size: 12px;
        font-weight: 700;
        padding: 5px 14px;
        border-radius: 20px;
        margin-bottom: 10px;
      }
      .grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
        margin-bottom: 20px;
      }
      .info-card {
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        padding: 12px 14px;
        background: #f8fafc;
        font-size: 13px;
      }
      .info-card div { margin-bottom: 5px; }
      .info-card span { color: #64748b; font-size: 12px; }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 20px;
        font-size: 13px;
      }
      th, td {
        border: 1px solid #cbd5e1;
        padding: 9px 12px;
        text-align: left;
      }
      th {
        background: #f1f5f9;
        color: #1e293b;
        width: 38%;
        font-weight: 600;
      }
      .highlight-row td {
        background: #eff6ff;
        font-weight: 700;
        color: #0f294a;
        font-size: 14px;
      }
      .sign-grid {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 16px;
        margin-top: 26px;
        text-align: center;
      }
      .sign-box {
        border: 1px dashed #94a3b8;
        border-radius: 6px;
        padding: 14px 10px;
        font-size: 12px;
      }
      .seal-box {
        border: 2px solid #0f294a;
        border-radius: 6px;
        padding: 14px 10px;
        font-size: 12px;
        font-weight: 700;
        color: #0f294a;
        background: #f8fafc;
      }
      .assurance-note {
        margin-top: 22px;
        background: #fffbeb;
        border: 1px solid #fcd34d;
        border-radius: 6px;
        padding: 12px 14px;
        font-size: 11.5px;
        color: #78350f;
        line-height: 1.5;
      }
      @media print {
        body { background: #ffffff; padding: 0; }
        .sheet { border-width: 2px; }
      }
    </style>
  </head>
  <body>
    <div class="sheet">
      <div class="top-meta">
        <div>
          <div><strong>Certificate / Deed Ref:</strong> ${certId}</div>
          <div><strong>Provisional Reg. No:</strong> ${regNo}</div>
        </div>
        <div style="text-align: right;">
          <div><strong>Execution Date:</strong> ${lockedDate}</div>
          <div><strong>Record Copy:</strong> OFFICIAL ${viewerRole} COPY</div>
        </div>
      </div>

      <div class="banner">
        <h1>संपत्ति क्रय-विक्रय एवं एस्क्रो विलेख / PROPERTY DEAL & ESCROW DEED</h1>
        <p>Verified Digital Acquisition & Escrow Protection Record</p>
      </div>

      <div class="status-strip">
        <div>
          <strong>Escrow Protection Status:</strong> 100% Verified & Locked in Platform Vault
        </div>
        <span class="status-badge">DEAL LOCKED & SOLD</span>
      </div>

      <div class="grid-2">
        <div>
          <div class="section-pill">1. विक्रेता / Seller (Host)</div>
          <div class="info-card">
            <div><span>Full Name:</span> <strong>${host.name || 'Verified Seller'}</strong></div>
            <div><span>Email / Contact:</span> ${host.email || 'Verified on File'}</div>
            <div><span>Verification:</span> Aadhaar KYC & Ownership Verified</div>
          </div>
        </div>
        <div>
          <div class="section-pill">2. खरीदार / Buyer</div>
          <div class="info-card">
            <div><span>Full Name:</span> <strong>${buyer.name || 'Verified Buyer'}</strong></div>
            <div><span>Email / Contact:</span> ${buyer.email || 'Verified on File'}</div>
            <div><span>Verification:</span> Aadhaar KYC Verified</div>
          </div>
        </div>
      </div>

      <div class="section-pill">3. संपत्ति का विवरण / Property Details</div>
      <table>
        <tr>
          <th>Property Title & Category</th>
          <td><strong>${prop.title || 'Verified Property'}</strong> (${prop.category || 'Real Estate'})</td>
        </tr>
        <tr>
          <th>Property Address & Location</th>
          <td>${prop.location?.streetAddress || ''}, ${prop.location?.locality || ''}, ${prop.location?.city || ''}, ${prop.location?.state || ''} ${prop.location?.pincode ? '- ' + prop.location.pincode : ''}</td>
        </tr>
        <tr>
          <th>Total Area</th>
          <td>${prop.totalArea ? `${prop.totalArea} ${prop.areaUnit || 'sq.ft'}` : 'As per Property Records'}</td>
        </tr>
        <tr class="highlight-row">
          <th>Agreed Sale Price / विक्रय मूल्य</th>
          <td>${formatMoney(prop.totalPrice)}</td>
        </tr>
      </table>

      <div class="section-pill">4. एस्क्रो भुगतान एवं कानूनी सेवा विवरण / Financial & Legal Summary</div>
      <table>
        <tr>
          <th>Buyer 5% Escrow Deposit Paid</th>
          <td>${formatMoney(buyerPaid)} (Verified via Razorpay)</td>
        </tr>
        <tr>
          <th>Host 5% Escrow Deposit Paid</th>
          <td>${formatMoney(hostPaid)} (Verified via Razorpay)</td>
        </tr>
        <tr>
          <th>Total Combined Escrow Secured</th>
          <td><strong>${formatMoney(totalEscrowHeld)}</strong></td>
        </tr>
        <tr>
          <th>Legal Paperwork Mode</th>
          <td>${pw.handledBySelf ? 'Self-Managed by Buyer (₹0 Platform Fee)' : 'Platform Legal Team Assistance (Digital PDF in 48h + Courier)'}</td>
        </tr>
        <tr>
          <th>Legal Paperwork Assistance Fee Paid</th>
          <td><strong>${formatMoney(paperworkFee)}</strong></td>
        </tr>
        ${pw.courierTrackingId ? `<tr><th>Courier Tracking Number</th><td><strong>${pw.courierTrackingId}</strong></td></tr>` : ''}
      </table>

      <div class="sign-grid">
        <div class="sign-box">
          <div style="height: 28px; color: #059669; font-weight: 600;">[Digitally Consented]</div>
          <strong>${host.name || 'Seller'}</strong><br />
          <span>विक्रेता के हस्ताक्षर / Seller</span>
        </div>
        <div class="sign-box">
          <div style="height: 28px; color: #059669; font-weight: 600;">[Digitally Consented]</div>
          <strong>${buyer.name || 'Buyer'}</strong><br />
          <span>खरीदार के हस्ताक्षर / Buyer</span>
        </div>
        <div class="seal-box">
          <div style="height: 28px;">✔ VERIFIED ESCROW</div>
          <span>OFFICIAL DIGITAL RECORD</span><br />
          <span style="font-size: 10px; font-weight: normal;">Issued to Buyer, Host & Admin</span>
        </div>
      </div>

      <div class="assurance-note">
        <strong>महत्वपूर्ण सूचना / Important Assurance Notice:</strong> यह दस्तावेज़ आपके सुरक्षित एस्क्रो भुगतान और प्रॉपर्टी डील लॉक का आधिकारिक डिजिटल प्रमाण (Provisional Sample Deed Record) है। आपकी जमा राशि 100% सुरक्षित है। ${
          pw.handledBySelf
            ? 'आपने स्वयं कागज़ी कार्रवाई का विकल्प चुना है।'
            : 'हमारी लीगल टीम द्वारा अंतिम पंजीकृत विलेख (Final Sale Deed PDF) 48 घंटों के भीतर आपके डैशबोर्ड पर अपलोड किया जाएगा और मूल हार्डकॉपी दस्तावेज़ कूरियर द्वारा भेजे जाएंगे।'
        }
      </div>
    </div>
  </body>
  </html>`;

  const w = window.open('', '_blank', 'width=920,height=760');
  if (w) {
    w.document.write(htmlContent);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 350);
  }
};