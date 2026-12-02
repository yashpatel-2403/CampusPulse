# 🎓 Campus Pulse — Smart Complaint Management System

A full-stack MERN web application for LD College of Engineering, Ahmedabad.  
Students submit campus complaints with photos and GPS pins. Admins manage, track, and resolve them with real-time notifications, analytics, and a Snapchat-style heatmap.

---

## 🏗️ Project Structure

```
campus-pulse/
├── backend/
│   └── src/
│       ├── config/          # DB, Cloudinary, env validation
│       ├── controllers/     # Route handlers (auth, complaint, admin, config)
│       ├── middleware/      # JWT protect, adminOnly, ObjectId validator
│       ├── models/          # User, Complaint, Notification, CampusConfig
│       ├── routes/          # Express routers
│       ├── sockets/         # Socket.io setup with rooms
│       └── utils/           # seed, validation helpers, http helpers
└── frontend/
    └── src/
        ├── components/      # Reusable UI, CampusMapPicker, NotificationBell
        ├── constants/       # LDCE boundary, building list
        ├── context/         # Auth + Socket contexts
        ├── layouts/         # Student + Admin layouts
        ├── pages/           # All page components
        └── services/        # Axios API client, boundary service
```

---

## ⚙️ Tech Stack

| Layer       | Technology                                  |
|-------------|---------------------------------------------|
| Frontend    | React 18, Vite, Tailwind CSS, Framer Motion |
| Backend     | Node.js, Express.js                         |
| Database    | MongoDB Atlas, Mongoose                     |
| Auth        | JWT, bcrypt                                 |
| Real-time   | Socket.io (WebSocket + polling fallback)    |
| Maps        | Leaflet, React-Leaflet                      |
| Charts      | Recharts                                    |
| Images      | Cloudinary (memory → stream upload)         |
| Security    | Helmet, compression, rate limiting, CORS    |
| Deployment  | Vercel (FE) + Render (BE) + MongoDB Atlas   |

---

## 🔒 Security Features

- JWT authentication with 7-day expiry
- bcrypt password hashing (12 rounds)
- Rate limiting on `/api/auth` (30 requests / 15 min)
- Helmet.js security headers
- CORS restricted to allowed origins
- Input validation and RegExp escaping
- MongoDB ObjectId validation middleware
- File upload validation (type + 5MB size limit)
- Cloudinary cleanup on complaint deletion/update
- Environment variable validation at startup

---

## 📱 Features

- **Student**: Register, login, submit complaints (3-step wizard with campus map pin + photo), track status, edit/delete pending complaints, real-time notifications
- **Admin**: Dashboard with live stats, manage all complaints (search, filter, sort, paginate), change status/priority, assign complaints, view analytics charts, Snapchat-style heatmap, edit campus boundary polygon
- **Real-time**: Socket.io notifications for new complaints (admin) and status/priority changes (student)
- **Campus Map**: Restricted to LDCE boundary with ray-casting polygon check, nearest building auto-detection, admin-editable boundary stored in MongoDB
