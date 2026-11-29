# Phase 05B — Command Centre API Contract

## Endpoint

`GET /api/dashboard/command-centre`

- **Auth**: `Bearer <accessToken>` required (`401` if missing/invalid/inactive).
- **Authorization**: `admin`, `superadmin` (`403` for `coordinator` and `participant`).
- **Cache**: 30-second in-memory TTL cache keyed by `viewerRole:range:fromDay:toDay:eventId`.

## Query Parameters

| Parameter | Type | Default | Validation |
| :--- | :--- | :--- | :--- |
| `range` | string | `'30d'` | Must be `'7d'`, `'30d'`, `'90d'`, or `'custom'`. Else `400`. |
| `from` | string (`YYYY-MM-DD` or ISO) | — | Allowed only when `range === 'custom'`; required with `to`; must be `<= to`; span `<= 366` days. Else `400`. |
| `to` | string (`YYYY-MM-DD` or ISO) | — | Allowed only when `range === 'custom'`; required with `from`. Else `400`. |
| `eventId` | Mongo ObjectId string | `null` | Optional; invalid ObjectId returns `400`; non-existent Event returns `404`. |

## Response Shape (`200 OK`)

```json
{
  "success": true,
  "data": {
    "generatedAt": "ISO-8601",
    "cached": false,
    "filters": { "range": "30d", "from": "YYYY-MM-DD", "to": "YYYY-MM-DD", "timezone": "Asia/Kolkata", "eventId": null },
    "eventsFilterOptions": [{ "eventId": "...", "title": "...", "eventType": "solo" }],
    "festivalOverview": { "title": "Lakshya 2026", "institution": "L. D. College of Engineering", "location": "Ahmedabad, Gujarat", "timezone": "Asia/Kolkata", "totalEvents": 0, "openRegistrationEvents": 0, "closedRegistrationEvents": 0, "allTimeRegistrations": 0 },
    "kpis": { "totalRegistrations": 0, "totalParticipants": 0, "distinctParticipants": 0, "confirmedRegistrations": 0, "pendingRegistrations": 0, "freeRegistrations": 0, "registrationsDeltaPct": null, "registrationsDeltaStatus": "flat", "grossCapturedRevenue": 0, "revenueDeltaPct": null, "revenueDeltaStatus": "flat" },
    "registrationIntelligence": { "series": [{ "date": "YYYY-MM-DD", "registrations": 0, "participants": 0, "revenue": 0 }], "peakDay": null, "averagePerDay": 0, "totalRegistrations": 0, "deltaPct": null, "deltaStatus": "flat" },
    "revenueOverview": { "currency": "INR", "grossCapturedRevenue": 0, "capturedTransactionCount": 0, "netRevenue": 0, "refundedAmount": 0, "refundedOrdersCount": 0, "pendingPaymentAmount": 0, "pendingPaymentCount": 0, "failedPaymentCount": null, "failedPaymentAmount": null, "refundTrackingNote": "...", "revenueScopeNote": null },
    "eventPerformance": [{ "eventId": "...", "title": "...", "category": "...", "eventType": "solo", "isPaid": true, "isRegistrationOpen": true, "capacity": 100, "allTimeRegistrations": 0, "allTimeParticipants": 0, "periodRegistrations": 0, "capacityPercent": 0, "isOverCapacity": false }],
    "websiteStatus": { "publicWebsiteUrl": "https://lakshya.ldce.ac.in", "previewImage": "/assets/ldce1.jpg", "registrationAvailability": "open", "openEventsCount": 0, "closedEventsCount": 0, "totalEventsCount": 0, "healthStatus": "Not monitored" },
    "recentRegistrations": [{ "id": "...", "participantName": "...", "college": "...", "eventId": "...", "eventTitle": "...", "eventType": "solo", "registrationMode": "individual", "teamName": null, "status": "confirmed", "paymentStatus": "success", "createdAt": "ISO-8601" }],
    "actionCentre": { "thresholds": {}, "totalAlerts": 0, "countsBySeverity": {}, "alerts": [] }
  }
}
```

