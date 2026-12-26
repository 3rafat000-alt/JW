# Internal WhatsApp bridge. No auth/session or env files are copied into the image.
FROM node:22-alpine
RUN apk add --no-cache git
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY scripts ./scripts
RUN node scripts/patch-baileys.mjs
COPY src ./src
RUN mkdir /data && chown node:node /data
USER node
CMD ["node", "src/index.js"]
