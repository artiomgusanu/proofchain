FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY packages packages
COPY verifier/package.json verifier/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY client/package.json client/
RUN npm ci --workspace verifier --ignore-scripts
COPY verifier verifier
USER node
WORKDIR /app/verifier
EXPOSE 50051
CMD ["node", "src/server.js"]
