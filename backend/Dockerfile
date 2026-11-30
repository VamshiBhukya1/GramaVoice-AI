FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY backend/package.json ./backend/package.json
RUN npm ci --omit=dev

COPY backend ./backend
WORKDIR /app/backend

ENV PORT=5000
EXPOSE 5000
USER node
CMD ["node", "src/server.js"]
