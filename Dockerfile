FROM node:22-slim

WORKDIR /app

# Install dependencies (package.json has no package-lock.json committed)
COPY package.json ./
RUN npm install --no-audit --no-fund

# Copy project source and build Vite frontend
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["node", "server.ts"]
