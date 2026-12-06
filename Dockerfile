# CivicLens on one port, for an EC2 host. No Caddy.
# This image builds the React app, then runs Express. Express serves the pages and the API.
#
# Build from the project root:
#   docker build -t civiclens .
#
# Postgres stays outside this image (on the EC2 instance, or RDS).
# Pass secrets at run time. backend/.env is not copied into the image.
#
# A new database needs its tables first (run this once, and again after pulling new migrations):
#   docker run --rm -e DB_URL=postgresql://USER:PASSWORD@HOST:5432/civiclens \
#     civiclens npx sequelize-cli db:migrate
#
#   docker run --rm -p 4000:4000 \
#     -e DB_URL=postgresql://USER:PASSWORD@HOST:5432/civiclens \
#     -e JWT_KEY=change-me \
#     -e SALT=10 \
#     civiclens
#
# Open http://<ec2-public-ip>:4000
# The security group must allow inbound TCP 4000.
# Inside the container, DB_URL must not use localhost unless Postgres is in that same container.

FROM node:22-bookworm-slim AS frontend
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# Empty means the browser calls this same server (/auth, /issues, and the rest).
ARG VITE_API_URL=
# Empty means the Contact page uses the address in frontend/src/config.ts. Set your own with --build-arg.
ARG VITE_CONTACT_EMAIL=
ENV VITE_API_URL=$VITE_API_URL \
    VITE_CONTACT_EMAIL=$VITE_CONTACT_EMAIL
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4000 \
    STATIC_DIR=/app/public
COPY backend/package.json backend/package-lock.json ./
# --include=dev keeps sequelize-cli in the image, so the same image can run the migrations:
#   docker run --rm -e DB_URL=... civiclens npx sequelize-cli db:migrate
RUN npm ci --include=dev
COPY backend/ ./
COPY --from=frontend /app/dist ./public
EXPOSE 4000
USER node
CMD ["node", "server.js"]
