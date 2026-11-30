# Bharosa Vaani - one small image, no build step, no packages to install.
FROM node:20-alpine

WORKDIR /app

# Only the files the app needs at run time.
# --chown so the unprivileged user below can always read them.
COPY --chown=node:node package.json server.js ./
COPY --chown=node:node public ./public

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0

EXPOSE 3000

# Run as the unprivileged user that the official image provides.
USER node

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/healthz || exit 1

CMD ["node", "server.js"]
