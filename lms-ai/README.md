# LMS AI/ML Fundamentals (Static SPA)

A self-contained, zero-backend web app to teach AI/ML basics with interactive simulations, quizzes, and a lightweight forum with a hint bot. Data is stored in localStorage.

## Run

Open index.html directly in a browser, or serve with a simple static server:

```bash
python3 -m http.server --directory /workspace/lms-ai 8000
```

Visit http://localhost:8000

## Features
- Dashboard with progress, points, and badges
- Course modules with glossary tooltips and custom module support
- Simulations: Linear Regression and Classification Boundary
- Quizzes with real-time feedback and a coding exercise
- Forum with basic hint assistant
- Admin panel to upload files (stored in localStorage) and create modules
- Export/Import progress to/from JSON