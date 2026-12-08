# Healthcare Connect

[![Live demo](https://img.shields.io/badge/Live%20demo-Open%20the%20app-22c55e?style=for-the-badge)](https://health-care-g4uk.onrender.com)
[![Admin](https://img.shields.io/badge/Admin-Sign%20in-6366f1?style=for-the-badge)](https://health-care-g4uk.onrender.com/admin/login)

> Demo hosted on a free plan: the first visit can take up to a minute to wake up, and data resets on restart.

# Healthcare Connect (Phase 1 simulation)

Light glass-style UI. All modules work as a SIMULATION: data is sample data
saved only in your browser (localStorage). No real hospital, payment, SMS,
government or emergency-agency connection exists.

## Run
    npm install
    npm run dev

## Modules
Home, Find Healthcare, Emergency (real tel:112 link), Ambulance Desk, Rural Access
(offline queue, sync, duplicate conflicts, Hindi/Marathi labels, read aloud),
Document Assistance, Marketplace, Medical Records (consent), Blood Donors,
Community, Education & Careers, Business Network, Healthcare Network.

To reset the demo: browser DevTools > Application > Local Storage > clear keys starting with "hc:".
