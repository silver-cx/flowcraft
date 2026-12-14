FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json ./
COPY server/package.json server/
COPY client/package.json client/

RUN cd server && npm install
RUN cd client && npm install

COPY server/ server/
COPY client/ client/

RUN cd client && npm run build
RUN cd server && npm run build

FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/server/package.json server/
COPY --from=builder /app/server/dist server/dist/
COPY --from=builder /app/server/node_modules server/node_modules/
COPY --from=builder /app/client/dist client/dist/

RUN mkdir -p server/data

ENV NODE_ENV=production
ENV PORT=3001
ENV HOST=0.0.0.0

EXPOSE 3001

CMD ["node", "server/dist/index.js"]
