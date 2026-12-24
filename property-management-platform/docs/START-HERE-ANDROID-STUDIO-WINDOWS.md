# Start here — Android Studio (Windows)
Open the extracted monorepo root, not a Gradle project. Follow steps 1–3 in the root README.md. Use the terminal to install dependencies, configure local environment and start MongoDB/Redis/Mailpit/MinIO. The web app runs at http://localhost:5173 and talks to the Express API at http://localhost:5000. The web signup screens provide the end-to-end Auth smoke flow.
The API supports direct HTTP testing per docs/auth-api.md. The Auth phase is not production approved; complete the live database/SMTP review before beginning Users.
