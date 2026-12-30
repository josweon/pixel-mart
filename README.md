# PIXELMART

90s Toy Aisle Video Game Store — full-stack e-commerce storefront (vanilla HTML/CSS/JS frontend + Spring Boot 4 / Java 17 + MySQL backend).

- **Live Storefront (GitHub Pages):** https://josweon.github.io/pixel-mart/
- **API Host (Render Free Tier):** `https://pixel-mart-api-i2u7.onrender.com`

---

## Cloud Deployment Setup (Free Tier — Option 1)

### 1. Create a Free MySQL Database (Aiven or TiDB Cloud)
1. Sign up for a free MySQL database on **[Aiven](https://aiven.io/)** or **[TiDB Cloud](https://tidbcloud.com/)**.
2. Run `backend/database/create_database_videogamestore.sql` against your cloud database to create and seed the tables.
3. Copy your JDBC URL (e.g., `jdbc:mysql://<host>:<port>/<db>?sslMode=REQUIRED`), username, and password.

### 2. Deploy the Spring Boot Backend on Render (1-Click Blueprint)
1. Go to **[Render](https://dashboard.render.com/)** → **New +** → **Blueprint**.
2. Connect this repo (`josweon/pixel-mart`). Render will automatically detect `render.yaml` and `backend/Dockerfile`.
3. Fill in the prompted environment variables:
   - `DB_URL` — your cloud MySQL JDBC URL
   - `DB_USERNAME` — your cloud MySQL username
   - `DB_PASSWORD` — your cloud MySQL password
4. Click **Apply** and wait for `pixel-mart-api` to finish building.
5. If Render assigns a slightly different URL than `https://pixel-mart-api.onrender.com`, update `frontend/js/config.js` and push to `main` — GitHub Pages will auto-redeploy in ~20 seconds.
