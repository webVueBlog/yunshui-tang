# 云水堂 · 生产镜像
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

# 只装生产依赖（ws 一个）
COPY package*.json ./
RUN npm ci --omit=dev

COPY server.js ./
COPY public ./public

# 非 root 运行；数据目录可写（merit.json 落盘位置）
RUN mkdir -p /app/data && chown -R node:node /app
USER node

ENV PORT=8923
EXPOSE 8923

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8923)+'/api/regions').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
