FROM node:24-alpine
WORKDIR /srv
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY src ./src
ENV PORT=3100
EXPOSE 3100
USER node
CMD ["node", "src/main.ts"]
